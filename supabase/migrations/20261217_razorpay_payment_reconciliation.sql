-- BillChaser Razorpay account connection and payment reconciliation.
-- Gateway credentials are encrypted by the app before they are written to these tables.
-- The webhook inserts one captured transaction per payment ID; partial payments remain outstanding.

alter table public.payments
  add column if not exists provider text,
  add column if not exists provider_payment_id text;

create unique index if not exists payments_provider_payment_id_uidx
  on public.payments (provider, provider_payment_id)
  where provider is not null and provider_payment_id is not null;

create table if not exists public.payment_gateway_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('razorpay')),
  account_label text not null default 'Razorpay account',
  api_key_id text not null,
  api_secret_ciphertext text not null,
  webhook_secret_ciphertext text not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create table if not exists public.invoice_payment_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  connection_id uuid not null references public.payment_gateway_connections(id) on delete cascade,
  provider text not null check (provider in ('razorpay')),
  provider_payment_link_id text not null unique,
  reference_id text not null unique,
  short_url text not null,
  amount numeric(18, 4) not null,
  currency text not null,
  status text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_gateway_webhook_events (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.payment_gateway_connections(id) on delete cascade,
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  provider_payment_id text,
  processed_at timestamptz not null default now(),
  unique (connection_id, provider_event_id)
);

create index if not exists payment_gateway_connections_user_idx
  on public.payment_gateway_connections(user_id, provider);

create index if not exists invoice_payment_links_invoice_idx
  on public.invoice_payment_links(user_id, invoice_id, created_at desc);

create index if not exists payment_gateway_webhook_events_connection_idx
  on public.payment_gateway_webhook_events(connection_id, processed_at desc);

alter table public.payment_gateway_connections enable row level security;
alter table public.invoice_payment_links enable row level security;
alter table public.payment_gateway_webhook_events enable row level security;

-- Credentials and webhook records are accessed only through authenticated server APIs
-- using the Supabase service role. No direct client table policies are created.
grant all privileges on public.payment_gateway_connections to service_role;
grant all privileges on public.invoice_payment_links to service_role;
grant all privileges on public.payment_gateway_webhook_events to service_role;

create or replace function public.record_provider_invoice_payment(
  p_user_id uuid,
  p_invoice_id uuid,
  p_amount numeric,
  p_currency text,
  p_payment_date date,
  p_payment_method text,
  p_reference text,
  p_notes text,
  p_provider text,
  p_provider_payment_id text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_payment_id uuid;
  v_total_paid numeric(18, 4);
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero.';
  end if;

  if nullif(trim(p_provider), '') is null
     or nullif(trim(p_provider_payment_id), '') is null then
    raise exception 'Provider and provider payment ID are required.';
  end if;

  select *
    into v_invoice
    from public.invoices
   where id = p_invoice_id
     and user_id = p_user_id
   for update;

  if not found then
    raise exception 'Invoice not found for this payment connection.';
  end if;

  if upper(coalesce(v_invoice.currency, 'USD')) <> upper(coalesce(p_currency, 'USD')) then
    raise exception 'Payment currency does not match the invoice currency.';
  end if;

  select id
    into v_payment_id
    from public.payments
   where provider = p_provider
     and provider_payment_id = p_provider_payment_id
   limit 1;

  if v_payment_id is not null then
    return v_payment_id;
  end if;

  insert into public.payments (
    invoice_id,
    user_id,
    amount,
    currency,
    payment_date,
    payment_method,
    reference,
    notes,
    provider,
    provider_payment_id
  )
  values (
    p_invoice_id,
    p_user_id,
    p_amount,
    upper(coalesce(p_currency, v_invoice.currency, 'USD')),
    coalesce(p_payment_date, current_date),
    coalesce(nullif(trim(p_payment_method), ''), 'Razorpay'),
    p_reference,
    p_notes,
    p_provider,
    p_provider_payment_id
  )
  on conflict (provider, provider_payment_id)
    where provider is not null and provider_payment_id is not null
    do nothing
  returning id into v_payment_id;

  if v_payment_id is null then
    select id
      into v_payment_id
      from public.payments
     where provider = p_provider
       and provider_payment_id = p_provider_payment_id
     limit 1;

    return v_payment_id;
  end if;

  select coalesce(sum(amount), 0)
    into v_total_paid
    from public.payments
   where invoice_id = p_invoice_id
     and user_id = p_user_id;

  if v_total_paid + 0.000001 >= v_invoice.amount then
    update public.invoices
       set status = 'paid'
     where id = p_invoice_id
       and user_id = p_user_id;
  elsif v_total_paid > 0
        and lower(coalesce(v_invoice.status, '')) <> 'paid' then
    update public.invoices
       set status = 'partially_paid'
     where id = p_invoice_id
       and user_id = p_user_id;
  end if;

  return v_payment_id;
end;
$$;

revoke all on function public.record_provider_invoice_payment(
  uuid, uuid, numeric, text, date, text, text, text, text, text
) from public, anon, authenticated;

grant execute on function public.record_provider_invoice_payment(
  uuid, uuid, numeric, text, date, text, text, text, text, text
) to service_role;
