-- Temporary, explicitly authorized pre-launch access.
-- Does not create subscriptions or consume free trials.

begin;

create table if not exists public.billing_prelaunch_access (
  user_id uuid primary key
    references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.billing_prelaunch_access
  enable row level security;

revoke all on public.billing_prelaunch_access
from public, anon, authenticated;

grant select, insert, update, delete
on public.billing_prelaunch_access
to service_role;

create or replace function
public.billchaser_prelaunch_entitlements(
  p_user_id uuid default null
)
returns table (
  user_id uuid,
  expires_at timestamptz
)
language sql
stable
security invoker
set search_path = public
as $$
  select a.user_id, a.expires_at
  from public.billing_prelaunch_access a
  where a.revoked_at is null
    and a.expires_at > now()
    and (
      p_user_id is null
      or a.user_id = p_user_id
    )
    and not exists (
      select 1
      from public.billing_subscriptions s
      where s.user_id = a.user_id
        and (
          s.first_paid_at is not null
          or s.provider_subscription_id is not null
        )
    );
$$;

revoke all on function
public.billchaser_prelaunch_entitlements(uuid)
from public, anon, authenticated;

grant execute on function
public.billchaser_prelaunch_entitlements(uuid)
to service_role;

create or replace function
public.billchaser_user_has_access(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id = auth.uid()
    and (
      exists (
        select 1
        from public.billing_subscriptions s
        where s.user_id = p_user_id
          and (
            (
              s.status = 'active'
              and s.current_period_end > now()
            )
            or (
              s.status = 'trialing'
              and s.trial_ends_at > now()
            )
            or (
              s.status = 'past_due'
              and s.past_due_ends_at > now()
            )
            or (
              s.status = 'canceled'
              and coalesce(s.cancel_at_period_end, false)
              and s.current_period_end > now()
            )
          )
      )
      or exists (
        select 1
        from public.billchaser_prelaunch_entitlements(
          p_user_id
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

notify pgrst, 'reload schema';

commit;
