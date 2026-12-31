
-- BillChaser billing security hardening.
-- Preserves the security fixes verified in staging.
-- Requires the preceding billing migrations.

begin;

alter table public.billing_subscriptions
  add column if not exists dodo_product_id text,
  add column if not exists past_due_ends_at timestamptz,
  add column if not exists last_webhook_event_at timestamptz;

-- Backend permissions.
grant select, insert, update
on public.billing_subscriptions
to service_role;

grant select, insert, update, delete
on table
  public.billing_trial_claims,
  public.billing_checkout_attempts,
  public.billing_webhook_events
to service_role;

-- Remove unnecessary client permissions.
revoke truncate, trigger, references
on table
  public.billing_subscriptions,
  public.billing_checkout_attempts,
  public.billing_webhook_events,
  public.billing_trial_claims
from public, anon, authenticated;

-- Enable billing table RLS.
alter table public.billing_subscriptions
  enable row level security;

alter table public.billing_trial_claims
  enable row level security;

alter table public.billing_checkout_attempts
  enable row level security;

alter table public.billing_webhook_events
  enable row level security;

-- Prevent duplicate trial claims.
create unique index if not exists
  billing_trial_claims_customer_email_uidx
on public.billing_trial_claims (lower(customer_email))
where customer_email is not null;

create unique index if not exists
  billing_trial_claims_dodo_customer_id_uidx
on public.billing_trial_claims (dodo_customer_id)
where dodo_customer_id is not null;

-- Disable legacy database-only trial creation.
do $$
begin
  if to_regprocedure(
    'public.start_billing_trial(uuid,text)'
  ) is not null then
    execute 'revoke all on function
      public.start_billing_trial(uuid,text)
      from public, anon, authenticated, service_role';
  end if;
end;
$$;

-- Subscription entitlement function.
create or replace function
public.billchaser_user_has_access(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id = auth.uid() and exists (
    select 1
    from public.billing_subscriptions s
    where s.user_id = p_user_id
      and (
        (
          s.status = 'active'
          and s.current_period_end is not null
          and s.current_period_end > now()
        )
        or (
          s.status = 'trialing'
          and s.trial_ends_at is not null
          and s.trial_ends_at > now()
        )
        or (
          s.status = 'past_due'
          and s.past_due_ends_at is not null
          and s.past_due_ends_at > now()
        )
        or (
          s.status = 'canceled'
          and coalesce(s.cancel_at_period_end, false)
          and s.current_period_end is not null
          and s.current_period_end > now()
        )
      )
  );
$$;

revoke all on function
public.billchaser_user_has_access(uuid)
from public, anon;

grant execute on function
public.billchaser_user_has_access(uuid)
to authenticated, service_role;

-- Preserve ownership policies and enforce entitlements.
do $$
declare
  target_table text;
begin
  foreach target_table in array array[
    'invoices',
    'customers',
    'payments',
    'reminder_settings',
    'email_templates',
    'reminder_logs'
  ]
  loop
    execute format(
      'alter table public.%I enable row level security',
      target_table
    );

    execute format(
      'drop policy if exists
       billchaser_subscription_access on public.%I',
      target_table
    );

    execute format(
      'create policy billchaser_subscription_access
       on public.%I
       as restrictive
       for all
       to authenticated
       using (
         public.billchaser_user_has_access(auth.uid())
       )
       with check (
         public.billchaser_user_has_access(auth.uid())
       )',
      target_table
    );
  end loop;
end;
$$;

ALTER TABLE public.billing_webhook_events
ADD COLUMN IF NOT EXISTS processing_status
text NOT NULL DEFAULT 'pending';

ALTER TABLE public.billing_webhook_events
ADD COLUMN IF NOT EXISTS processed_at
timestamptz;

-- Enforce valid webhook processing states.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid =
      'public.billing_webhook_events'::regclass
      and conname =
        'billing_webhook_events_processing_status_check'
  ) then
    alter table public.billing_webhook_events
      add constraint billing_webhook_events_processing_status_check
      check (
        processing_status in (
          'pending',
          'processed',
          'failed'
        )
      );
  end if;
end;
$$;
notify pgrst, 'reload schema';

commit;
