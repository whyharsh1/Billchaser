# BillChaser billing setup (Dodo Payments)

This branch implements a one-time 7-day free trial followed by recurring billing:
- Monthly: USD $9 every month.
- Annual: USD $89 every year.
- Trial: 7 days, once per BillChaser account, normalized payer email and Dodo customer.
- A payment method is collected at hosted checkout. Dodo starts the first recurring charge at the end of the trial unless the customer cancels before then.
- No grandfathering: existing and new accounts follow the same subscription policy.
- Existing users without a current entitlement are redirected to Billing and must complete checkout. They can claim the one-time trial if their BillChaser account has no prior trial/paid history and their Dodo customer has not claimed a trial.
- An account or payer that has already used the trial can subscribe again, but the selected recurring plan is charged at checkout with no second trial.

## 1. Apply the Supabase migration as part of the rollout

**Production-impact warning:** this is Option C / no grandfathering. As soon as the migration is applied to your live Supabase project, existing users without a valid trial or paid subscription will lose access to protected workspace data until they complete checkout. It does not charge anyone or create subscriptions automatically.

Prepare Dodo TEST products, webhook credentials, and the Cloudflare deployment before the production cutover. Prefer a separate Supabase staging project for the first full test. Do not run this migration in the live project until you are ready to enforce the policy for every user.

In Supabase Dashboard, open **SQL Editor** and run the complete migration:

`supabase/migrations/20261211000100_dodo_trial_billing.sql`

It adds trial claims, checkout attempts, webhook idempotency, Dodo subscription fields, a server-side entitlement function, and restrictive subscription-access policies for invoice/customer/reminder data.

**Option C / no grandfathering:** applying this migration enforces paid/trial entitlement for all authenticated users. Existing users who do not already have a valid trial or paid subscription will be sent to Billing and their protected workspace data will remain inaccessible until they complete Dodo checkout. No existing user is automatically charged or enrolled. A prior trial/paid record makes that account ineligible for another free trial.

The unique index on `billing_subscriptions(user_id)` assumes there is one subscription row per user. If the migration reports duplicate user rows, stop and inspect those rows before adding the unique index; do not delete records blindly.

## 2. Create recurring TEST products in Dodo

In the Dodo Payments **Test Mode** dashboard, create two products:
1. Monthly subscription product: USD $9, recurring every 1 month.
2. Annual subscription product: USD $89, recurring every 1 year.

Make each product a **Subscription** product, not a one-time product. Use a long subscription period / no near-term fixed end so the subscription continues renewing. Dodo's guidance recommends a long subscription period for ongoing SaaS plans.

The checkout API applies the 7-day trial with `subscription_data.trial_period_days = 7`. Do not configure a separate paid trial fee. Make sure the product/business setting for a **card-optional $0 trial is OFF**: BillChaser requires a payment method so Dodo can automatically charge the chosen recurring price after the trial.

Copy the two TEST product IDs. They are different from LIVE product IDs.

## 3. Configure a TEST webhook in Dodo

Create a TEST-mode webhook endpoint:

`https://staging.billchaser.net/api/webhooks/dodo`

Subscribe to these events:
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

Copy the webhook signing secret. The application verifies Standard Webhooks signatures and ignores duplicate event IDs.

Enable the Dodo Customer Portal and allow customers to manage/cancel subscriptions. BillChaser's Billing page creates a customer-portal session so a trial user can cancel before the first recurring charge.

## 4. Configure local and Cloudflare environment variables

For local development, use `.env.local`. For staging builds, use `.env.staging` based on `.env.staging.example`. Add the Dodo TEST secrets and product IDs to the staging Worker in Cloudflare separately; do not add TEST credentials to the production Worker.

```dotenv
DODO_PAYMENTS_API_KEY=YOUR_DODO_TEST_API_KEY
DODO_PAYMENTS_ENVIRONMENT=test_mode
DODO_PAYMENTS_WEBHOOK_KEY=YOUR_DODO_TEST_WEBHOOK_SECRET
DODO_PRODUCT_ID_MONTHLY=YOUR_DODO_TEST_MONTHLY_SUBSCRIPTION_PRODUCT_ID
DODO_PRODUCT_ID_ANNUAL=YOUR_DODO_TEST_ANNUAL_SUBSCRIPTION_PRODUCT_ID
NEXT_PUBLIC_APP_URL=https://staging.billchaser.net
```

Do not paste secret values into GitHub, chat, screenshots, or source files. The repository's `.gitignore` excludes `.env*` files except the tracked example templates.

## 5. Test before enabling LIVE mode

Test in Dodo TEST mode only:
1. A new test account chooses monthly or annual, completes hosted checkout with a Dodo test payment method, and receives a `subscription.active` webhook.
2. Billing shows `trialing` and an accurate trial end date; dashboard/invoices become accessible.
3. The same account cannot claim another 7-day trial.
4. Customer Portal opens and trial cancellation works; protected app data stops being available after the entitlement end.
5. A trial that reaches renewal becomes `active` only after the `subscription.renewed` webhook is received.
6. A previously trialed account can subscribe again, but gets no second trial.

Do not test with a real card while the environment is set to LIVE. Do not switch `DODO_PAYMENTS_ENVIRONMENT` to `live_mode` until test webhooks, trial cancellation, recurring renewal, and customer portal actions have all been verified.

## 6. Isolated Cloudflare staging environment

Do not deploy Dodo TEST credentials to the production Worker. The repository now defines a separate Worker named `bill-chaser-staging` and a staging-only checkout guard.

Before the first staging deploy:

1. Create a **separate Supabase staging project**. Do not point the staging Worker at the production Supabase database.
2. Apply the billing migration and the application's required schema migrations to that staging project only.
3. Add the staging Supabase URL, publishable key, and service-role secret to the `bill-chaser-staging` Worker environment.
4. Add Dodo TEST API key, TEST webhook secret, and TEST monthly/annual product IDs to the same staging Worker.
5. In Cloudflare, attach the custom domain `staging.billchaser.net` to the `bill-chaser-staging` Worker. Do not attach it to the production Worker.
6. Set the staging Worker variables `BILLCHASER_ENV=staging` and `NEXT_PUBLIC_APP_URL=https://staging.billchaser.net`.

The staging checkout API permits TEST mode only when both the request hostname is `staging.billchaser.net` and the Worker has `BILLCHASER_ENV=staging`. Production hostnames require `live_mode`. Staging cron jobs are disabled so test reminders cannot be sent to customers.

Copy `.env.staging.example` to `.env.staging` and fill it with the dedicated staging Supabase project credentials plus Dodo TEST credentials/product IDs. The deployment script loads this file for build-time public Supabase configuration, validates that Dodo is in TEST mode and that the staging URL is selected, then builds and deploys the separate Worker. The file is gitignored.

Deploy the staging Worker from the repository root:

```powershell
npm.cmd run deploy:staging
```

Configure a separate Dodo TEST webhook at:

`https://staging.billchaser.net/api/webhooks/dodo`

Do not reuse the production database or production Dodo webhook secret for staging.

## 7. Local development and eventual LIVE cutover

For local development, use Dodo TEST credentials in `.env.local` and run the app with the normal local development command. Do not point local or staging tests at the production Supabase project.

Do not deploy Dodo TEST credentials to the production Worker. After staging checkout, webhook delivery, trial, cancellation, renewal and portal tests pass, prepare a separate production cutover with LIVE product IDs, LIVE API key and LIVE webhook secret. Only then set the production Worker's `DODO_PAYMENTS_ENVIRONMENT=live_mode`.

## Implementation notes

- The checkout return URL is informational only. Access is granted by a verified Dodo subscription webhook, not by a browser redirect.
- The one-time trial claim is recorded server-side in `billing_trial_claims`, keyed to the BillChaser user, normalized payer email and Dodo customer ID.
- Server-side subscription checks and restrictive Supabase RLS policies enforce trial/paid access.
- Manual and scheduled reminder emails are skipped for accounts without current entitlement.
