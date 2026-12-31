-- BillChaser atomic Dodo webhook processing.
-- Requires the preceding billing security migration.

begin;
-- Store independently verified payment evidence.
alter table public.billing_subscriptions
  add column if not exists last_verified_payment_id text,
  add column if not exists verified_paid_period_start timestamptz,
  add column if not exists verified_paid_period_end timestamptz,
  add column if not exists payment_verified_at timestamptz;

-- Track provider event chronology separately from
-- the time BillChaser processes a webhook.
alter table public.billing_subscriptions
  add column if not exists
    last_provider_event_at timestamptz,
  add column if not exists
    provider_subscription_created_at timestamptz;

-- Preserve provider event timestamps for auditing.
alter table public.billing_webhook_events
  add column if not exists
    provider_event_at timestamptz;

-- Pending webhook events must not have an automatic
-- successful processing timestamp.
alter table public.billing_webhook_events
  alter column processed_at drop not null,
  alter column processed_at drop default;
  -- Durable merchant reconciliation for duplicate trials.
create table if not exists public.billing_trial_reconciliation (
  dodo_subscription_id text primary key,
  user_id uuid not null,
  dodo_customer_id text not null,
  checkout_attempt_id uuid,
  reason text not null,
  status text not null default 'pending'
    check (
      status in (
        'pending',
        'cancelled',
        'manual_review'
      )
    ),
  attempt_count integer not null default 0
    check (attempt_count >= 0),
  last_error text,
  last_attempt_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.billing_trial_reconciliation
  enable row level security;

revoke all on table public.billing_trial_reconciliation
  from public, anon, authenticated;

grant select, insert, update
  on table public.billing_trial_reconciliation
  to service_role;

create index if not exists
  billing_trial_reconciliation_pending_idx
  on public.billing_trial_reconciliation (created_at)
  where status = 'pending';
-- Acquire a transaction-scoped lock for a webhook event.
-- Must be called inside the webhook processing RPC.
create or replace function public.billchaser_lock_webhook_event(
  p_event_id text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_event_id is null or btrim(p_event_id) = '' then
    raise exception 'Webhook event ID is required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'billchaser:webhook:' || p_event_id,
      0
    )
  );

  return not exists (
    select 1
    from public.billing_webhook_events
    where event_id = p_event_id
  );
end;
$$;

revoke all on function
public.billchaser_lock_webhook_event(text)
from public, anon, authenticated;

grant execute on function
public.billchaser_lock_webhook_event(text)
to service_role;
-- Serialize billing changes for the same user.
create or replace function public.billchaser_lock_billing_user(
  p_user_id uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_user_id is null then
    raise exception 'Billing user ID is required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'billchaser:billing:user:' || p_user_id::text,
      0
    )
  );
end;
$$;

revoke all on function
public.billchaser_lock_billing_user(uuid)
from public, anon, authenticated;

grant execute on function
public.billchaser_lock_billing_user(uuid)
to service_role;
-- Internal webhook event completion helper.
-- Called within the main billing transaction.
create or replace function public.billchaser_record_webhook_event(
  p_event_id text,
  p_event_type text,
  p_provider_event_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.billing_webhook_events (
    event_id,
    event_type,
    provider_event_at,
    processing_status,
    processed_at
  )
  values (
    p_event_id,
    p_event_type,
    p_provider_event_at,
    'processed',
    now()
  );
end;
$$;

revoke all on function
public.billchaser_record_webhook_event(text, text, timestamptz)
from public, anon, authenticated;

grant execute on function
public.billchaser_record_webhook_event(text, text, timestamptz)
to service_role;
-- Inspect the current subscription while holding
-- the billing user's transaction lock.
create or replace function public.billchaser_subscription_snapshot(
  p_user_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current public.billing_subscriptions%rowtype;
begin
  perform public.billchaser_lock_billing_user(p_user_id);

  select *
  into v_current
  from public.billing_subscriptions
  where user_id = p_user_id
  for update;

  if not found then
    return null;
  end if;

  return to_jsonb(v_current);
end;
$$;

revoke all on function
public.billchaser_subscription_snapshot(uuid)
from public, anon, authenticated;

grant execute on function
public.billchaser_subscription_snapshot(uuid)
to service_role;
-- Main atomic subscription processing transaction.
create or replace function public.billchaser_process_dodo_webhook(
  p_event_id text,
  p_expected_snapshot jsonb,
  p_event_type text,
  p_provider_event_at timestamptz,
  p_user_id uuid,
  p_subscription_id text,
  p_subscription_created_at timestamptz,
  p_product_id text,
  p_plan_interval text,
  p_customer_id text,
  p_customer_email text,
  p_attempt_id uuid,
  p_trial_days integer,
  p_provider_status text,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_cancel_at_period_end boolean,
  p_past_due_ends_at timestamptz,
  p_verified_payment_id text,
  p_verified_paid_start timestamptz,
  p_verified_paid_end timestamptz,
  p_verified_payment_created_at timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current public.billing_subscriptions%rowtype;
  v_attempt public.billing_checkout_attempts%rowtype;
  v_claim public.billing_trial_claims%rowtype;
  v_same_subscription boolean;
  v_status text;
  v_first_paid_at timestamptz;
  v_trial_start timestamptz;
  v_trial_end timestamptz;
  v_now timestamptz := now();
  v_has_verified_payment boolean := false;
begin
  if p_user_id is null
    or p_provider_event_at is null
    or nullif(btrim(p_subscription_id), '') is null
    or nullif(btrim(p_product_id), '') is null
    or p_plan_interval is null
    or p_plan_interval not in ('monthly', 'annual')
    or p_trial_days is null
    or p_trial_days not in (0, 7)
  then
    raise exception 'Invalid subscription event';
  end if;

  if not public.billchaser_lock_webhook_event(p_event_id) then
    return jsonb_build_object(
      'received', true,
      'duplicate', true
    );
  end if;

  perform public.billchaser_lock_billing_user(p_user_id);

  select *
  into v_current
  from public.billing_subscriptions
  where user_id = p_user_id
  for update;

  -- Reject a snapshot if another transaction changed
-- the subscription while provider data was retrieved.
if (
  case
    when v_current.user_id is null then null::jsonb
    else to_jsonb(v_current)
  end
) is distinct from p_expected_snapshot
then
  raise exception 'Concurrent billing update; retry webhook'
    using errcode = '40001';
end if;
  v_same_subscription := coalesce(
    v_current.provider_subscription_id = p_subscription_id,
    false
  );

   -- Prevent quarantined subscriptions from being
  -- activated by subsequent provider events.
  if exists (
    select 1
    from public.billing_trial_reconciliation
    where dodo_subscription_id = p_subscription_id
  ) then
    perform public.billchaser_record_webhook_event(
      p_event_id,
      p_event_type,
      p_provider_event_at
    );

    return jsonb_build_object(
      'received', true,
      'processed', true,
      'reconciliation_required', true,
      'reason', 'previously_quarantined_subscription'
    );
  end if;
  -- Validate the exact checkout attempt.
  if p_attempt_id is not null then
    select *
    into v_attempt
    from public.billing_checkout_attempts
    where id = p_attempt_id
      and user_id = p_user_id
      and product_id = p_product_id
      and plan_interval = p_plan_interval
    for update;

    if not found then
      raise exception 'Checkout attempt mismatch';
    end if;

    if v_attempt.dodo_subscription_id is not null
      and v_attempt.dodo_subscription_id <> p_subscription_id
    then
      raise exception 'Checkout subscription mismatch';
    end if;
  end if;

    -- Quarantine subscriptions with a conflicting trial claim.
  -- Preserve the legitimate subscription and checkout lock.
  if not v_same_subscription
    and p_trial_days = 7
    and p_provider_status = 'active'
    and v_attempt.id is not null
    and v_attempt.status = 'pending'
    and v_attempt.trial_days = 7
    and nullif(btrim(p_customer_id), '') is not null
    and nullif(btrim(p_customer_email), '') is not null
    and exists (
      select 1
      from public.billing_trial_claims
      where dodo_subscription_id <> p_subscription_id
        and (
          user_id = p_user_id
          or dodo_customer_id = p_customer_id
          or lower(customer_email) =
            lower(btrim(p_customer_email))
        )
    )
  then
    insert into public.billing_trial_reconciliation (
      dodo_subscription_id,
      user_id,
      dodo_customer_id,
      checkout_attempt_id,
      reason,
      status
    )
    values (
      p_subscription_id,
      p_user_id,
      p_customer_id,
      v_attempt.id,
      'duplicate_trial_claim',
      'manual_review'
    )
    on conflict (dodo_subscription_id) do nothing;

    perform public.billchaser_record_webhook_event(
      p_event_id,
      p_event_type,
      p_provider_event_at
    );

    return jsonb_build_object(
      'received', true,
      'processed', true,
      'reconciliation_required', true,
      'reason', 'duplicate_trial_claim'
    );
  end if;
  -- New subscriptions require a verified checkout.
  if not v_same_subscription then
    if v_attempt.id is null
      or v_attempt.status <> 'pending'
      or v_attempt.trial_days <> p_trial_days
    then
      raise exception 'New subscription requires verified checkout';
    end if;

    if v_current.provider_subscription_id is not null then
      if (
  v_current.status = 'active'
  and v_current.current_period_end > v_now
)
or (
  v_current.status = 'trialing'
  and v_current.trial_ends_at > v_now
)
or (
  v_current.status = 'past_due'
  and v_current.past_due_ends_at > v_now
)
        or (
          v_current.status = 'canceled'
          and v_current.cancel_at_period_end
          and v_current.current_period_end > v_now
        )
      then
        raise exception 'Existing subscription requires reconciliation';
      end if;

      if v_current.provider_subscription_created_at is null
        or p_subscription_created_at is null
        or p_subscription_created_at <=
          v_current.provider_subscription_created_at
      then
        raise exception 'Subscription replacement chronology is uncertain';
      end if;
    end if;
  end if;

    -- Reconcile using the freshly retrieved provider state.
  -- Concurrent database changes are rejected by the
  -- expected snapshot comparison above.
  -- Event timestamps are retained for auditing.

  -- Preserve existing payment evidence and trial dates.
  if v_same_subscription then
    v_first_paid_at := v_current.first_paid_at;
    v_trial_start := v_current.trial_started_at;
    v_trial_end := v_current.trial_ends_at;
  end if;

  -- Create a trial claim within the same transaction.
  if p_provider_status = 'active'
  and p_trial_days = 7
  and v_first_paid_at is null
  and v_trial_start is null
  then
    if nullif(btrim(p_customer_email), '') is null
      or nullif(btrim(p_customer_id), '') is null
    then
      raise exception 'Trial customer identity is required';
    end if;

    if not v_same_subscription
      and (
        v_current.trial_started_at is not null
        or v_current.first_paid_at is not null
      )
    then
      raise exception 'Previous trial or paid subscription exists';
    end if;

    if p_subscription_created_at is null then
      raise exception 'Trial creation timestamp is required';
    end if;

    insert into public.billing_trial_claims (
      user_id,
      customer_email,
      dodo_customer_id,
      dodo_subscription_id,
      plan_interval,
      trial_started_at,
      trial_ends_at
    )
    values (
      p_user_id,
      lower(btrim(p_customer_email)),
      p_customer_id,
      p_subscription_id,
      p_plan_interval,
      p_subscription_created_at,
      least(
        coalesce(
          p_period_end,
          p_subscription_created_at + interval '7 days'
        ),
        p_subscription_created_at + interval '7 days'
      )
    )
    on conflict do nothing;

    select *
    into v_claim
    from public.billing_trial_claims
    where user_id = p_user_id
      and dodo_subscription_id = p_subscription_id;

        if not found then
      if v_same_subscription then
        raise exception 'Existing subscription trial claim requires reconciliation';
      end if;

      insert into public.billing_trial_reconciliation (
        dodo_subscription_id,
        user_id,
        dodo_customer_id,
        checkout_attempt_id,
        reason,
        status
      )
      values (
        p_subscription_id,
        p_user_id,
        p_customer_id,
        v_attempt.id,
        'concurrent_trial_claim_conflict',
        'manual_review'
      )
      on conflict (dodo_subscription_id) do nothing;

      perform public.billchaser_record_webhook_event(
        p_event_id,
        p_event_type,
        p_provider_event_at
      );

      return jsonb_build_object(
        'received', true,
        'processed', true,
        'reconciliation_required', true,
        'reason', 'concurrent_trial_claim_conflict'
      );
    end if;

    v_trial_start := v_claim.trial_started_at;
    v_trial_end := v_claim.trial_ends_at;
  end if;

  -- Validate independently verified payment evidence.
  if p_verified_payment_id is not null then
  if nullif(btrim(p_verified_payment_id), '') is null
    or p_verified_paid_start is null
    or p_verified_paid_end is null
    or p_verified_payment_created_at is null
    or p_verified_paid_start > v_now
    or p_verified_paid_end <= v_now
    or p_verified_paid_end <= p_verified_paid_start
  then
    raise exception 'Invalid verified payment evidence';
  end if;

  v_has_verified_payment := true;

  v_first_paid_at := least(
    v_first_paid_at,
    p_verified_payment_created_at
  );
  elsif p_verified_paid_start is not null
  or p_verified_paid_end is not null
  or p_verified_payment_created_at is not null
  then
  raise exception 'Incomplete verified payment evidence';
  end if;
  -- Determine access using the current provider status.
if p_provider_status in ('cancelled', 'canceled') then
  v_status := 'canceled';

elsif p_provider_status in ('failed', 'expired', 'paused') then
  v_status := 'expired';

elsif p_provider_status in ('past_due', 'on_hold') then
  v_status := 'past_due';

elsif p_provider_status = 'active' then
  if v_has_verified_payment then
    v_status := 'active';

  elsif v_trial_end > v_now
    and v_first_paid_at is null
  then
    v_status := 'trialing';

  else
    v_status := 'inactive';
  end if;

elsif p_provider_status = 'pending' then
  v_status := 'inactive';

else
  raise exception 'Unrecognized provider subscription status';
end if;


  -- Never grant unpaid grace-period access.
  if v_status = 'past_due'
    and v_first_paid_at is null
  then
    v_status := 'expired';
  end if;

  -- Apply subscription changes.
  insert into public.billing_subscriptions (
    user_id,
    provider,
    provider_customer_id,
    provider_subscription_id,
    provider_subscription_created_at,
    dodo_product_id,
    plan_interval,
    status,
    trial_started_at,
    trial_ends_at,
    first_paid_at,
    current_period_start,
    current_period_end,
    cancel_at_period_end,
    past_due_ends_at,
    renewal_price,
    currency,
    last_provider_event_at,
    last_webhook_event_at,
    updated_at
  )
  values (
    p_user_id,
    'dodo',
    coalesce(
      p_customer_id,
      case when v_same_subscription
        then v_current.provider_customer_id end
    ),
    p_subscription_id,
    coalesce(
      p_subscription_created_at,
      case when v_same_subscription
        then v_current.provider_subscription_created_at end
    ),
    p_product_id,
    p_plan_interval,
    v_status,
    v_trial_start,
    v_trial_end,
    v_first_paid_at,
    case
      when v_has_verified_payment
         then p_verified_paid_start
      else v_trial_start
    end,
    case
      when v_has_verified_payment
         then p_verified_paid_end
     when v_first_paid_at is null
         then v_trial_end
     else null
    end,
    coalesce(p_cancel_at_period_end, false),
    case when v_first_paid_at is not null
      then p_past_due_ends_at end,
    case when p_plan_interval = 'monthly'
      then 9 else 89 end,
    'USD',
case
  when v_same_subscription then
    greatest(
      v_current.last_provider_event_at,
      p_provider_event_at
    )
  else p_provider_event_at
end,
v_now,
v_now
  )
  on conflict (user_id) do update set
    provider = excluded.provider,
    provider_customer_id = excluded.provider_customer_id,
    provider_subscription_id = excluded.provider_subscription_id,
    provider_subscription_created_at =
      excluded.provider_subscription_created_at,
    dodo_product_id = excluded.dodo_product_id,
    plan_interval = excluded.plan_interval,
    status = excluded.status,
    trial_started_at = excluded.trial_started_at,
    trial_ends_at = excluded.trial_ends_at,
    first_paid_at = excluded.first_paid_at,
    current_period_start = excluded.current_period_start,
    current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end,
    past_due_ends_at = excluded.past_due_ends_at,
    renewal_price = excluded.renewal_price,
    currency = excluded.currency,
    last_provider_event_at = excluded.last_provider_event_at,
    last_webhook_event_at = excluded.last_webhook_event_at,
    updated_at = excluded.updated_at;

    -- Preserve historical payment evidence for the same
  -- subscription without extending current access.
  update public.billing_subscriptions
  set
    last_verified_payment_id = case
      when v_has_verified_payment
        then p_verified_payment_id
      when v_same_subscription
        then v_current.last_verified_payment_id
      else null
    end,
    verified_paid_period_start = case
      when v_has_verified_payment
        then p_verified_paid_start
      when v_same_subscription
        then v_current.verified_paid_period_start
      else null
    end,
    verified_paid_period_end = case
      when v_has_verified_payment
        then p_verified_paid_end
      when v_same_subscription
        then v_current.verified_paid_period_end
      else null
    end,
    payment_verified_at = case
      when v_has_verified_payment
        then v_now
      when v_same_subscription
        then v_current.payment_verified_at
      else null
    end
  where user_id = p_user_id
    and provider_subscription_id = p_subscription_id;
   -- Update only the verified checkout attempt.
  -- Do not release pending attempts based solely on
  -- a failed or cancelled subscription status.
  if v_attempt.id is not null then
    update public.billing_checkout_attempts
    set
      status = case
        when v_status in ('active', 'trialing')
          then 'completed'
        else status
      end,
      dodo_subscription_id = p_subscription_id,
      updated_at = v_now
    where id = v_attempt.id
      and status = 'pending';
  end if;

  -- Record completion only after every write succeeds.
  perform public.billchaser_record_webhook_event(
    p_event_id,
    p_event_type,
    p_provider_event_at
  );

  return jsonb_build_object(
    'received', true,
    'processed', true,
    'status', v_status
  );
end;
$$;

revoke all on function
public.billchaser_process_dodo_webhook(
  text, jsonb, text, timestamptz, uuid, text, timestamptz,
  text, text, text, text, uuid, integer, text,
  timestamptz, timestamptz, boolean, timestamptz,
  text, timestamptz, timestamptz, timestamptz
)
from public, anon, authenticated;

grant execute on function
public.billchaser_process_dodo_webhook(
  text, jsonb, text, timestamptz, uuid, text, timestamptz,
  text, text, text, text, uuid, integer, text,
  timestamptz, timestamptz, boolean, timestamptz,
  text, timestamptz, timestamptz, timestamptz
)
to service_role;

notify pgrst, 'reload schema';

commit;