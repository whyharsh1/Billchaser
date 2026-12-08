-- Count one BillChaser visit per browser tab session.
-- Refreshes and internal navigation do not create additional visit rows.
-- Only an aggregate timestamp is stored; no visitor ID or IP address is recorded.

create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  visited_at timestamptz not null default now()
);

create index if not exists site_visits_visited_at_idx
  on public.site_visits (visited_at desc);

alter table public.site_visits enable row level security;

revoke all on table public.site_visits from anon, authenticated;
grant all on table public.site_visits to service_role;
