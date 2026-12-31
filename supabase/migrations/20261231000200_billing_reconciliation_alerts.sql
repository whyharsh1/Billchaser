BEGIN;

ALTER TABLE public.billing_trial_reconciliation
  ADD COLUMN IF NOT EXISTS alert_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS alert_attempt_count integer
    NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS alert_last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS alert_last_error text,
  ADD COLUMN IF NOT EXISTS alert_email_id text;

CREATE INDEX IF NOT EXISTS
  billing_reconciliation_unsent_alerts_idx
ON public.billing_trial_reconciliation (created_at)
WHERE alert_sent_at IS NULL
  AND status IN ('pending', 'manual_review');

NOTIFY pgrst, 'reload schema';

COMMIT;