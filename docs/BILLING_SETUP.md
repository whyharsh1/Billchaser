# BillChaser subscription billing and launch setup

## Subscription pricing

- 7-day free trial, once per BillChaser account/customer.
- Monthly: USD $9, recurring every month.
- Annual: USD $89, recurring every year.
- Payment method is collected at hosted checkout. The first recurring charge is scheduled after the trial unless the customer cancels before it ends.
- A customer who has already used the trial can subscribe immediately without another trial.
- Existing subscribers are not silently charged or migrated to a new price. Existing Dodo subscriptions keep their provider price unless deliberately changed in Dodo.

## Dodo TEST products

In Dodo TEST mode, create two subscription products:
1. USD $9, recurring every 1 month.
2. USD $89, recurring every 1 year.

Use subscription products, not one-time products. The checkout API applies the 7-day trial using `subscription_data.trial_period_days = 7`; do not add a second product-native trial. Require a payment method at checkout.

Copy the TEST product IDs into:
- `DODO_PRODUCT_ID_MONTHLY`
- `DODO_PRODUCT_ID_ANNUAL`

The code changes price labels and local metadata, but the actual Dodo product prices must also be changed/created in Dodo TEST mode. Create separate LIVE products only after tests and Dodo account verification are complete.

## Dodo webhook

Create a TEST webhook pointing to:

`https://www.billchaser.net/api/webhooks/dodo`

Subscribe to:
- `subscription.active`
- `subscription.updated`
- `subscription.renewed`
- `subscription.on_hold`
- `subscription.past_due`
- `subscription.paused`
- `subscription.unpaused`
- `subscription.cancelled`
- `subscription.failed`
- `subscription.expired`
- `subscription.plan_changed`

Save its signing secret as `DODO_PAYMENTS_WEBHOOK_KEY`. The checkout return redirect is not proof of payment; BillChaser grants access from the verified Dodo webhook.

## Supabase rollout warning

The existing `20261211_dodo_trial_billing.sql` migration applies the selected no-grandfathering rule. It restricts workspace data access for accounts without a valid trial or paid subscription. It does not automatically charge existing customers. Test on a separate Supabase staging project and take a backup before running it in production.

After the Dodo migration has been reviewed and safely applied in staging, apply:

`supabase/migrations/20261216_pdf_and_payment_integrations.sql`

This second migration creates the private PDF bucket, invoice PDF metadata fields, payment provider integration records and idempotent payment reconciliation function. It depends on the entitlement function from the Dodo migration.

Do not apply either migration to production until you have reviewed the SQL and tested the no-grandfathering impact.

## Required server environment variables

Keep secrets out of source control and never paste them into chat or screenshots.

```dotenv
DODO_PAYMENTS_API_KEY=YOUR_DODO_TEST_API_KEY
DODO_PAYMENTS_ENVIRONMENT=test_mode
DODO_PAYMENTS_WEBHOOK_KEY=YOUR_DODO_TEST_WEBHOOK_SECRET
DODO_PRODUCT_ID_MONTHLY=YOUR_DODO_TEST_MONTHLY_SUBSCRIPTION_PRODUCT_ID
DODO_PRODUCT_ID_ANNUAL=YOUR_DODO_TEST_ANNUAL_SUBSCRIPTION_PRODUCT_ID
PAYMENT_WEBHOOK_ENCRYPTION_KEY=BASE64_ENCODED_32_BYTE_SECRET
NEXT_PUBLIC_APP_URL=https://www.billchaser.net
```

Generate a 32-byte encryption key in PowerShell using Node:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Use the same value wherever the same deployed environment must decrypt its stored provider secrets. Do not rotate it without a plan to re-encrypt stored webhook secrets. Keep TEST and LIVE credentials separate.

## Local dependency setup

After checking out this branch, run:

```powershell
npm.cmd install
npm.cmd run build
```

This refreshes `package-lock.json` for the PDF.js dependency and copies the PDF.js worker into `public` through the postinstall script. Do not use `npm ci` before the lockfile has been updated.

## Before production

- Confirm Dodo TEST checkout, trial, renewal, cancellation and portal flows.
- Confirm TEST product prices and recurring intervals in Dodo.
- Confirm the two migrations on staging with existing and new test accounts.
- Confirm Resend has a verified sending domain and the production sender is not `onboarding@resend.dev`.
- Configure and test the scheduled reminder trigger.
- Run the full application build and payment webhook test suite.
- Create LIVE Dodo products and webhook only after Dodo has approved the account for live processing.
