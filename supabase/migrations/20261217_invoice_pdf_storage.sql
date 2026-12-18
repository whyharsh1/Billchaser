-- BillChaser invoice PDF source storage.
-- PDFs are private. Each authenticated user can access only objects under their own UUID folder.

alter table public.invoices
  add column if not exists source_pdf_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invoice-pdfs',
  'invoice-pdfs',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf'];

drop policy if exists "Users can upload their invoice PDFs" on storage.objects;
create policy "Users can upload their invoice PDFs"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can read their invoice PDFs" on storage.objects;
create policy "Users can read their invoice PDFs"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can update their invoice PDFs" on storage.objects;
create policy "Users can update their invoice PDFs"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users can delete their invoice PDFs" on storage.objects;
create policy "Users can delete their invoice PDFs"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'invoice-pdfs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Add a restrictive guard in case another broad permissive storage policy exists.
-- Other buckets are unaffected; invoice-pdfs objects must always belong to auth.uid().
drop policy if exists "Invoice PDFs must belong to current user" on storage.objects;
create policy "Invoice PDFs must belong to current user"
on storage.objects
as restrictive
for all
to authenticated
using (
  bucket_id <> 'invoice-pdfs'
  or (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id <> 'invoice-pdfs'
  or (storage.foldername(name))[1] = auth.uid()::text
);
