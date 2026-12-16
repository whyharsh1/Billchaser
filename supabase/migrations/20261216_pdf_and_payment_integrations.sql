-- BillChaser core launch: PDF invoice storage and connected payment reconciliation.
-- Apply after 20261211_dodo_trial_billing.sql.

alter table public.invoices
  add column if not exists amount_paid numeric(14,2) not null default 0,
  add column if not exists pdf_storage_path text,
  add column if not exists pdf_file_name text,
  add column if not exists pdf_mime_type text;

alter table public.payments
  add column if not exists currency text,
  add column if not exists provider text,
  add column if not exists provider_payment_id text,
  add column if not exists external_reference text,
  add column if not exists paid_at timestamptz;

create unique index if not exists payments_provider_payment_uidx
  on public.payments(provider, provider_payment_id)
  where provider_payment_id is not null;

-- Rebuild paid totals from the existing payment ledger without downgrading
-- invoices already manually marked Paid.
update public.invoices i
set amount_paid = totals.total_paid,
    status = case
      when lower(coalesce(i.status, '')) = 'paid' then i.status
      when totals.total_paid >= coalesce(i.amount, 0) and totals.total_paid > 0 then 'Paid'
      when totals.total_paid > 0 then 'Partially Paid'
      else coalesce(i.status, 'Unpaid')
    end
from (
  select p.invoice_id, p.user_id, coalesce(sum(p.amount), 0)::numeric(14,2) as total_paid
  from public.payments p
  group by p.invoice_id, p.user_id
) totals
where i.id = totals.invoice_id
  and i.user_id = totals.user_id;

create table if not exists public.payment_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'razorpay')),
  display_name text not null,
  encrypted_webhook_secret text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, provider)
);

create table if not exists public.payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.payment_integrations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  provider_payment_id text,
  invoice_id uuid references public.invoices(id) on delete set null,
  amount numeric(14,2),
  currency text,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'applied', 'unmatched', 'ignored', 'failed')),
  processing_message text,
  payload jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(integration_id, provider_event_id)
);

create index if not exists payment_webhook_events_user_received_idx
  on public.payment_webhook_events(user_id, received_at desc);

alter table public.payment_integrations enable row level security;
alter table public.payment_webhook_events enable row level security;
grant all privileges on public.payment_integrations to service_role;
grant all privileges on public.payment_webhook_events to service_role;
-- No client policies: all access goes through authenticated server routes.
revoke all on public.payment_integrations from anon, authenticated;
revoke all on public.payment_webhook_events from anon, authenticated;

-- Atomic/idempotent reconciliation: one provider payment can be applied once.
create or replace function public.billchaser_record_external_payment(
  p_user_id uuid,
  p_invoice_id uuid,
  p_provider text,
  p_provider_payment_id text,
  p_amount numeric,
  p_currency text,
  p_external_reference text default null,
  p_paid_at timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invoice public.invoices%rowtype;
  v_existing public.payments%rowtype;
  v_total_paid numeric(14,2);
  v_remaining numeric(14,2);
  v_inserted integer;
  v_status text;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;
  if p_provider not in ('stripe', 'razorpay') then
    raise exception 'Unsupported payment provider';
  end if;
  if coalesce(trim(p_provider_payment_id), '') = '' then
    raise exception 'Provider payment ID is required';
  end if;

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Invoice not found for this workspace';
  end if;

  if upper(coalesce(v_invoice.currency, 'USD')) <> upper(coalesce(p_currency, v_invoice.currency, 'USD')) then
    raise exception 'Payment currency does not match invoice currency';
  end if;

  insert into public.payments (
    user_id, invoice_id, amount, currency, provider,
    provider_payment_id, external_reference, paid_at,
    payment_date, payment_method, reference
  )
  values (
    p_user_id, p_invoice_id, p_amount, upper(coalesce(p_currency, v_invoice.currency, 'USD')),
    p_provider, p_provider_payment_id, p_external_reference, coalesce(p_paid_at, now()),
    coalesce(p_paid_at, now())::date,
    case when p_provider = 'stripe' then 'Stripe' else 'Razorpay' end,
    p_external_reference
  )
  on conflict (provider, provider_payment_id)
    where provider_payment_id is not null
    do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    select * into v_existing
    from public.payments
    where provider = p_provider and provider_payment_id = p_provider_payment_id;

    if v_existing.invoice_id is distinct from p_invoice_id
       or v_existing.user_id is distinct from p_user_id then
      raise exception 'This provider payment was already associated with a different invoice';
    end if;
  end if;

  select coalesce(sum(amount), 0)::numeric(14,2)
    into v_total_paid
  from public.payments
  where invoice_id = p_invoice_id and user_id = p_user_id;

  v_remaining := greatest(0, coalesce(v_invoice.amount, 0) - v_total_paid);

  if lower(coalesce(v_invoice.status, '')) = 'paid' then
    v_status := 'Paid';
    v_remaining := 0;
  elsif v_total_paid >= coalesce(v_invoice.amount, 0) then
    v_status := 'Paid';
    v_remaining := 0;
  elsif v_total_paid > 0 then
    v_status := 'Partially Paid';
  else
    v_status := 'Unpaid';
  end if;

  update public.invoices
  set amount_paid = v_total_paid,
      status = v_status
  where id = p_invoice_id and user_id = p_user_id;

  return jsonb_build_object(
    'invoice_id', p_invoice_id,
    'invoice_status', v_status,
    'amount_paid', v_total_paid,
    'remaining_balance', v_remaining,
    'duplicate', (v_inserted = 0)
  );
end;
$$;

revoke all on function public.billchaser_record_external_payment(uuid, uuid, text, text, numeric, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.billchaser_record_external_payment(uuid, uuid, text, text, numeric, text, text, timestamptz) to service_role;

-- Private PDF bucket: each subscriber can access only their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoice-pdfs', 'invoice-pdfs', false, 12582912, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = 12582912,
    allowed_mime_types = array['application/pdf'];

drop policy if exists invoice_pdfs_select_own on storage.objects;
create policy invoice_pdfs_select_own
on storage.objects for select to authenticated
using (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.billchaser_user_has_access(auth.uid())
);

drop policy if exists invoice_pdfs_insert_own on storage.objects;
create policy invoice_pdfs_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.billchaser_user_has_access(auth.uid())
);

drop policy if exists invoice_pdfs_delete_own on storage.objects;
create policy invoice_pdfs_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.billchaser_user_has_access(auth.uid())
);
