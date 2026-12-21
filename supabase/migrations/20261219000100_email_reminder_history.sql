-- Extend the existing reminder log so users can review the subject and
-- rendered message content for manual and scheduled reminder attempts.
alter table public.reminder_logs
  add column if not exists email_subject text,
  add column if not exists email_body text;

create index if not exists reminder_logs_user_created_at_idx
  on public.reminder_logs (user_id, created_at desc);

grant select on public.reminder_logs to service_role;
