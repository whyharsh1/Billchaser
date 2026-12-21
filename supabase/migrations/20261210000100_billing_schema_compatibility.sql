-- Compatibility for staging databases that already contain the older
-- billing_trial_claims and billing_webhook_events table layouts.
-- Safe on fresh databases: the Dodo billing migration creates those tables
-- afterward, so this migration only changes them when they already exist.
-- Existing rows are preserved.

BEGIN;

DO $compat$
DECLARE
  event_sequence text;
BEGIN
  IF to_regclass('public.billing_trial_claims') IS NOT NULL THEN
    ALTER TABLE public.billing_trial_claims
      ADD COLUMN IF NOT EXISTS dodo_customer_id text,
      ADD COLUMN IF NOT EXISTS dodo_subscription_id text,
      ADD COLUMN IF NOT EXISTS plan_interval text;

    -- Preserve historical trial claims even when there is no matching
    -- subscription row. The legacy marker is deliberately not a provider ID.
    UPDATE public.billing_trial_claims AS claim
    SET
      dodo_subscription_id = COALESCE(
        NULLIF(claim.dodo_subscription_id, ''),
        'legacy:' || claim.user_id::text
      ),
      plan_interval = CASE
        WHEN claim.plan_interval IN ('monthly', 'annual') THEN claim.plan_interval
        WHEN subscription.plan_interval IN ('monthly', 'annual') THEN subscription.plan_interval
        ELSE 'monthly'
      END
    FROM public.billing_subscriptions AS subscription
    WHERE subscription.user_id = claim.user_id
      AND (
        claim.dodo_subscription_id IS NULL
        OR claim.dodo_subscription_id = ''
        OR claim.plan_interval IS NULL
        OR claim.plan_interval NOT IN ('monthly', 'annual')
      );

    UPDATE public.billing_trial_claims AS claim
    SET
      dodo_subscription_id = COALESCE(
        NULLIF(claim.dodo_subscription_id, ''),
        'legacy:' || claim.user_id::text
      ),
      plan_interval = CASE
        WHEN claim.plan_interval IN ('monthly', 'annual') THEN claim.plan_interval
        ELSE 'monthly'
      END
    WHERE claim.dodo_subscription_id IS NULL
       OR claim.dodo_subscription_id = ''
       OR claim.plan_interval IS NULL
       OR claim.plan_interval NOT IN ('monthly', 'annual');

    ALTER TABLE public.billing_trial_claims
      ALTER COLUMN dodo_subscription_id SET NOT NULL,
      ALTER COLUMN plan_interval SET NOT NULL;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conrelid = 'public.billing_trial_claims'::regclass
        AND conname = 'billing_trial_claims_plan_interval_check'
    ) THEN
      ALTER TABLE public.billing_trial_claims
        ADD CONSTRAINT billing_trial_claims_plan_interval_check
        CHECK (plan_interval IN ('monthly', 'annual'));
    END IF;

    CREATE UNIQUE INDEX IF NOT EXISTS billing_trial_claims_dodo_subscription_id_uidx
      ON public.billing_trial_claims (dodo_subscription_id);

    ALTER TABLE public.billing_trial_claims
      DROP CONSTRAINT IF EXISTS billing_trial_claims_user_id_fkey;
  END IF;

  IF to_regclass('public.billing_webhook_events') IS NOT NULL THEN
    ALTER TABLE public.billing_webhook_events
      ADD COLUMN IF NOT EXISTS event_id text;

    UPDATE public.billing_webhook_events
    SET event_id = COALESCE(provider, 'legacy') || ':' || provider_event_id
    WHERE event_id IS NULL
      AND provider_event_id IS NOT NULL;

    -- Retain the legacy provider columns for existing rows while allowing the
    -- new event_id-based Dodo handler to insert its records.
    ALTER TABLE public.billing_webhook_events
      ALTER COLUMN provider DROP NOT NULL,
      ALTER COLUMN provider_event_id DROP NOT NULL;

    CREATE UNIQUE INDEX IF NOT EXISTS billing_webhook_events_event_id_uidx
      ON public.billing_webhook_events (event_id)
      WHERE event_id IS NOT NULL;

    -- The legacy table used a BIGINT primary key without a default. Supply a
    -- sequence if the column is not already serial/identity-backed.
    event_sequence := pg_get_serial_sequence(
      'public.billing_webhook_events',
      'id'
    );

    IF event_sequence IS NULL THEN
      CREATE SEQUENCE IF NOT EXISTS public.billing_webhook_events_id_seq;
      ALTER SEQUENCE public.billing_webhook_events_id_seq
        OWNED BY public.billing_webhook_events.id;
      ALTER TABLE public.billing_webhook_events
        ALTER COLUMN id
        SET DEFAULT nextval('public.billing_webhook_events_id_seq'::regclass);

      PERFORM setval(
        'public.billing_webhook_events_id_seq'::regclass,
        GREATEST(
          COALESCE((SELECT MAX(id) FROM public.billing_webhook_events), 0) + 1,
          1
        ),
        false
      );

      event_sequence := 'public.billing_webhook_events_id_seq';
    END IF;

    EXECUTE format(
      'GRANT USAGE, SELECT, UPDATE ON SEQUENCE %s TO service_role',
      event_sequence::regclass
    );
  END IF;
END
$compat$;

COMMIT;
