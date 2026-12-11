-- BillChaser: Dodo Payments recurring subscriptions with a one-time 7-day trial.
-- Apply this migration in Supabase SQL Editor before enabling checkout in production.

-- Reuse the provider-neutral customer/subscription ID columns already
-- present in billing_subscriptions. Add only Dodo-specific metadata/state.
alter table public.billing_subscriptions
  add column if not exists dodo_product_id text,
  add column if not exists past_due_ends_at timestamptz,
  add column if not exists last_webhook_event_at timestamptz;

-- The API upserts one current subscription row per authenticated user.
create unique index if not exists billing_subscriptions_user_id_uidx
  on public.billing_subscriptions (user_id);

create unique index if not exists billing_subscriptions_provider_subscription_id_uidx
  on public.billing_subscriptions (provider_subscription_id)
  where provider_subscription_id is not null;

create table if not exists public.billing_trial_claims (
  user_id uuid primary key, -- Intentionally retained after account deletion to prevent trial reuse.
  customer_email text,
  dodo_customer_id text,
  dodo_subscription_id text not null unique,
  plan_interval text not null check (plan_interval in ('monthly', 'annual')),
  trial_started_at timestamptz not null,
  trial_ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.billing_trial_claims
  add column if not exists customer_email text;

create unique index if not exists billing_trial_claims_customer_email_uidx
  on public.billing_trial_claims (lower(customer_email))
  where customer_email is not null;

create unique index if not exists billing_trial_claims_dodo_customer_id_uidx
  on public.billing_trial_claims (dodo_customer_id)
  where dodo_customer_id is not null;

-- Preserve any trial that predates Dodo so Option C does not issue a second trial.
-- The legacy marker is deliberately not a real provider subscription ID.
insert into public.billing_trial_claims (
  user_id,
  customer_email,
  dodo_customer_id,
  dodo_subscription_id,
  plan_interval,
  trial_started_at,
  trial_ends_at
)
select
  s.user_id,
  lower(u.email),
  null,
  'legacy:' || s.user_id::text,
  case when s.plan_interval in ('monthly', 'annual') then s.plan_interval else 'monthly' end,
  s.trial_started_at,
  s.trial_ends_at
from public.billing_subscriptions s
left join auth.users u on u.id = s.user_id
where s.trial_started_at is not null
  and s.trial_ends_at is not null
on conflict (user_id) do nothing;

create table if not exists public.billing_checkout_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_interval text not null check (plan_interval in ('monthly', 'annual')),
  product_id text not null,
  customer_email text not null,
  trial_days integer not null check (trial_days in (0, 7)),
  dodo_session_id text unique,
  checkout_url text,
  dodo_subscription_id text,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed', 'expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent a user from opening multiple concurrent checkouts.
create unique index if not exists billing_checkout_attempts_one_pending_per_user_uidx
  on public.billing_checkout_attempts (user_id)
  where status = 'pending';

create index if not exists billing_checkout_attempts_user_created_idx
  on public.billing_checkout_attempts (user_id, created_at desc);

create table if not exists public.billing_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

alter table public.billing_trial_claims enable row level security;
alter table public.billing_checkout_attempts enable row level security;
alter table public.billing_webhook_events enable row level security;

drop policy if exists billing_trial_claims_select_own on public.billing_trial_claims;
create policy billing_trial_claims_select_own
  on public.billing_trial_claims
  for select to authenticated
  using (user_id = auth.uid());

-- Explicit grants for API access. RLS still limits trial claims to the owning user.
grant select on public.billing_trial_claims to authenticated;
grant all privileges on public.billing_trial_claims to service_role;
grant all privileges on public.billing_checkout_attempts to service_role;
grant all privileges on public.billing_webhook_events to service_role;

-- The service role alone may create checkout attempts and process webhook events.
-- No end-user policies are intentionally created for those two tables.

create or replace function public.billchaser_user_has_access(p_user_id uuid)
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
        (s.status = 'active'
          and s.current_period_end is not null
          and s.current_period_end > now())
        or (s.status = 'trialing'
          and s.trial_ends_at is not null
          and s.trial_ends_at > now())
        or (s.status = 'past_due'
          and s.past_due_ends_at is not null
          and s.past_due_ends_at > now())
        or (s.status = 'canceled'
          and coalesce(s.cancel_at_period_end, false) = true
          and s.current_period_end is not null
          and s.current_period_end > now())
      )
  );
$$;

revoke all on function public.billchaser_user_has_access(uuid) from public, anon;
grant execute on function public.billchaser_user_has_access(uuid) to authenticated, service_role;

-- Retire the previous database-only trial starter. All trials must now
-- originate from an authenticated Dodo checkout and a verified provider webhook.
do $$
begin
  if to_regprocedure('public.start_billing_trial(uuid,text)') is not null then
    execute 'revoke all on function public.start_billing_trial(uuid,text) from public, anon, authenticated, service_role';
  end if;
end;
$$;

-- Restrictive policies preserve each table's existing user-ownership policies,
-- while additionally requiring a valid trial or paid subscription.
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
    if to_regclass('public.' || target_table) is not null
       and exists (
         select 1
         from information_schema.columns c
         where c.table_schema = 'public'
           and c.table_name = target_table
           and c.column_name = 'user_id'
       ) then
      execute format('alter table public.%I enable row level security', target_table);

      -- Preserve the table's existing permissive ownership/operation policies.
      -- Add only a restrictive entitlement check; this must not grant new CRUD rights.
      execute format('drop policy if exists billchaser_subscription_access on public.%I', target_table);
      execute format(
        'create policy billchaser_subscription_access on public.%I as restrictive for all to authenticated using (public.billchaser_user_has_access(auth.uid())) with check (public.billchaser_user_has_access(auth.uid()))',
        target_table
      );
    end if;
  end loop;
end;
$$;
