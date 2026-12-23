-- Aggregate page-view counter for BillChaser.
-- This records one row for each rendered page view without cookies, visitor IDs,
-- IP addresses, referrers, or user-level identifiers.

create table if not exists public.site_page_views (
  id uuid primary key default gen_random_uuid(),
  viewed_at timestamptz not null default now()
);

create index if not exists site_page_views_viewed_at_idx
  on public.site_page_views (viewed_at desc);

alter table public.site_page_views enable row level security;

revoke all on table public.site_page_views from anon, authenticated;
grant all on table public.site_page_views to service_role;
