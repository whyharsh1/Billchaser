BEGIN;

ALTER TABLE public.billing_checkout_attempts
  ADD COLUMN IF NOT EXISTS checkout_request jsonb,
  ADD COLUMN IF NOT EXISTS checkout_request_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS provider_expires_at timestamptz;

NOTIFY pgrst, 'reload schema';

COMMIT;