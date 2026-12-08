-- BillChaser free sponsorship-supported model.
-- Run this migration in the Supabase SQL Editor before enabling the public forms/counter.

create table if not exists public.site_unique_visitors (
  visitor_id uuid primary key,
  first_seen_at timestamptz not null default now()
);

alter table public.site_unique_visitors enable row level security;
revoke all on table public.site_unique_visitors from anon, authenticated;
grant all on table public.site_unique_visitors to service_role;

create table if not exists public.sponsor_slots (
  slot_number smallint primary key check (slot_number between 1 and 5),
  sponsor_name text,
  tagline text,
  website_url text,
  logo_url text,
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint sponsor_slots_valid_dates check (
    ends_at is null or starts_at is null or ends_at > starts_at
  )
);

insert into public.sponsor_slots (slot_number)
select generate_series(1, 5)
on conflict (slot_number) do nothing;

alter table public.sponsor_slots enable row level security;
revoke all on table public.sponsor_slots from anon, authenticated;
grant all on table public.sponsor_slots to service_role;

create table if not exists public.sponsor_applications (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  contact_email text not null,
  website_url text,
  message text,
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'approved', 'rejected', 'converted')),
  created_at timestamptz not null default now()
);

create index if not exists sponsor_applications_created_at_idx
  on public.sponsor_applications (created_at desc);

alter table public.sponsor_applications enable row level security;
revoke all on table public.sponsor_applications from anon, authenticated;
grant all on table public.sponsor_applications to service_role;
