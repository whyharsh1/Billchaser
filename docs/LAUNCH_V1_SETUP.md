# BillChaser Launch V1 setup

This branch keeps BillChaser focused on invoice management and automated email reminders. The AI Accounts Receivable expansion and WhatsApp are out of scope for this launch.

## Updated BillChaser subscription pricing

- 7-day free trial, once per account.
- Monthly: USD $9, recurring every month.
- Annual: USD $89, recurring every year.
- A payment method is collected during Dodo checkout. The chosen plan renews automatically after the trial unless cancelled before it ends.

Create NEW Dodo TEST subscription products at $9/month and $89/year. The existing $5/$50 product IDs must not be reused. Update the monthly and annual product IDs in local and Cloudflare environment settings. Use separate LIVE product IDs and webhook secret for the eventual live cutover.

## Supabase API keys (required for production authentication)

BillChaser must use Supabase's new API key types:

- Browser/client: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, beginning with `sb_publishable_`.
- Server/Worker: `SUPABASE_SECRET_KEY`, beginning with `sb_secret_`.

Do not use the disabled legacy `anon` or `service_role` JWT keys (typically beginning with `eyJ`). Creating the new keys does not automatically update existing build variables.

**Important for Cloudflare deployments:** Next.js embeds `NEXT_PUBLIC_*` values into browser assets at build time. Update `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the local build environment (normally `.env.local`) before running `npm.cmd run deploy`; changing only a Worker runtime secret does not rewrite an already-built browser bundle. Set the matching new `SUPABASE_SECRET_KEY` in Cloudflare Worker secrets as well.

The `prebuild`, `prepreview`, `predeploy` and `preupload` checks now stop the command unless the local build has a valid `sb_publishable_` key. The check never prints the key value.

## 1. PDF invoice import

The invoice creation page supports text-based PDF files up to 10 MB.

- PDF text is extracted in the browser using PDF.js.
- Extracted fields prefill the invoice form. The user must review and save the values.
- The original PDF is saved in the private Supabase Storage bucket `invoice-pdfs`.
- Invoice rows store the private storage path in `source_pdf_path`.
- Invoice details creates a short-lived signed URL to open the original PDF.
- Image-only/scanned PDFs are not OCR'd in this first release. Users must use a text-based PDF or enter the missing fields manually.

Apply this migration to a staging Supabase project first:

`supabase/migrations/20261217_invoice_pdf_storage.sql`

The storage bucket is private and RLS policies restrict objects to the user's own UUID folder.

PDF.js 6.5.438 requires Node.js >=22.13.0 or >=24. Check the local version with:

```powershell
node -v
```

## 2. Freelancer-owned Razorpay account

Razorpay is the first supported customer-payment gateway in Launch V1. This is separate from Dodo Payments, which only bills the freelancer for their BillChaser subscription.

Each freelancer connects their own Razorpay account in **Settings → Payment Integrations**:

- Razorpay Key ID
- Razorpay Key Secret
- Razorpay Webhook Secret

The server validates the API credentials before saving. API and webhook secrets are encrypted using AES-GCM before being stored in Supabase. The encryption key must be a base64-encoded 32-byte value.

Generate one key in PowerShell:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Add the resulting value to each of these local files/secrets:
- `.env.local`
- `.dev.vars`
- `.env.cloudflare` / Cloudflare Worker secret

Variable name:

```dotenv
PAYMENT_GATEWAY_ENCRYPTION_KEY=YOUR_BASE64_32_BYTE_KEY
```

**Keep this key safe and stable. Do not commit it or paste it into chat.** Existing stored credentials cannot be decrypted after this key is changed unless they are re-encrypted with the new key.

After saving the connection, copy the webhook URL shown in the BillChaser settings page. In the freelancer's Razorpay dashboard, add the endpoint under Account & Settings → Webhooks. Configure the same Webhook Secret entered in BillChaser and subscribe to:

- `payment_link.paid`
- `payment_link.partially_paid`

Razorpay webhook requests are verified against their raw request body and the stored per-freelancer webhook secret. Duplicate event IDs are ignored. For this first release, BillChaser processes the two payment-link events above and fetches the link's authoritative captured `payments[]` list to reconcile each instalment. Other Razorpay event types are acknowledged but not used to update invoices.

### Creating a payment link

1. Connect Razorpay in Settings → Payment Integrations.
2. Open an invoice.
3. In Payment Summary, select **Create Razorpay link**.
4. Share the link with the customer.

BillChaser creates the link under that freelancer's Razorpay account. Partial payments are enabled. A live link is reused when its provider-side amount due still matches the invoice balance. Stale links are cancelled before a replacement is created.

**First-release matching scope:** payments from BillChaser-generated Razorpay payment links are matched using the stored provider payment-link ID. Other Razorpay transactions are not automatically assigned to invoices unless their webhook metadata/reference can be mapped safely. BillChaser does not guess an invoice by matching only a customer name or amount.

### Partial and full payment behaviour

- Each captured Razorpay payment is written as a separate row in `payments`.
- Provider payment IDs are unique for idempotency.
- A partial payment reduces the invoice's remaining balance; the invoice remains partially unpaid.
- A fully paid invoice is marked Paid.
- The manual and scheduled reminder senders calculate the remaining balance. A fully paid invoice is skipped; reminders for a partially paid invoice refer to the remaining balance.
- Refunds and chargebacks are not automatically reconciled in this first release. Review these in Razorpay and adjust the invoice/payment records until refund webhook handling is added.

Apply this migration to a staging Supabase project first:

`supabase/migrations/20261217_razorpay_payment_reconciliation.sql`

### Email reminder history

BillChaser reuses the existing `reminder_logs` table for manual and scheduled email activity. The history API scopes every query to the authenticated user and, when requested, to one invoice. The invoice details page includes an **Email Reminder History** panel, and the dashboard navigation opens the account-wide **Email Reminder History** page.

Apply this migration to the staging Supabase project before testing the history UI:

`supabase/migrations/20261219_email_reminder_history.sql`

The history stores the rendered email subject and text content, the recipient address, reminder type, send timestamp, Resend message ID and failure reason. **Sent to Resend** means Resend accepted the send request; it is not a confirmed inbox delivery. Delivery and bounce webhooks are not part of this feature.

## 3. Dodo subscription billing

Apply and test the existing Dodo migration on a staging Supabase project before the live database:

`supabase/migrations/20261211_dodo_trial_billing.sql`

**Production-impact warning:** this is the no-grandfathering policy. Applying it to the live project restricts existing accounts without a currently valid trial or paid subscription until they check out. It does not automatically charge or enroll users.

The Dodo subscription webhook currently stores the new renewal prices of $9/month and $89/year. Test new product IDs, trial activation, cancellation, first renewal, failed payments, customer portal and webhook retries before enabling LIVE mode.

## 4. Environment variables

Alongside the existing Supabase, Resend, Dodo and scheduler variables, configure:

```dotenv
PAYMENT_GATEWAY_ENCRYPTION_KEY=YOUR_BASE64_32_BYTE_KEY
```

Never put real credentials in Git, source files, screenshots or chat. The repository's environment files remain local and ignored.

## 5. Local verification before deploy

From the Windows project folder:

```powershell
git fetch origin
git checkout launch-v1-existing-app
git pull --ff-only origin launch-v1-existing-app
npm.cmd install
npm.cmd run build
```

The install step updates and validates the PDF.js package-lock metadata on your machine. If it fails, stop and share the complete terminal error before running deployment. Do not deploy until the build succeeds.

## 6. Required test matrix

### PDF import
- A text-based invoice PDF prefills the customer name/email, invoice number, amount, currency, issue date and due date where labels are recognised.
- Seller email is not mistaken for customer email.
- Ambiguous dates remain blank for review.
- A scanned PDF displays the supported-format warning.
- File larger than 10 MB and non-PDF files are rejected.
- The saved PDF is private and can be opened only by the invoice owner through a short-lived signed URL.
- A duplicate invoice is detected/reviewed before the freelancer creates another reminder schedule (deduplication of PDF contents is not automatic yet).

### Razorpay
- Invalid Key ID/Secret cannot be saved.
- Webhook signature mismatch is rejected.
- Replayed webhook event is ignored.
- A BillChaser-created payment link can be paid in Test Mode.
- One partial payment creates one payment row and shows the reduced balance.
- A second partial payment creates a separate row.
- Final payment makes the invoice Paid and automatic reminders stop.
- Duplicate payment webhook does not double-count.
- A payment for one freelancer cannot update another freelancer's invoice.
- Old payment links are not left active when the remaining balance changes.
- Manual reminder and scheduled reminder email use the remaining amount and include an active Razorpay payment link, if present.

### Email reminder history
- A manual reminder appears against the correct invoice with recipient, time, subject and saved message content.
- A scheduled reminder appears in the same history.
- Failed attempts show the error reason.
- The account-wide Email Activity page shows only records belonging to the signed-in user.
- The UI describes successful sends as accepted by Resend, not as delivered to the inbox.

### Dodo
- New monthly and annual checkout use the new $9/$89 TEST products.
- Trial activation, one-trial enforcement, cancellation, first renewal, failed payment and portal all work.
- Dodo product IDs and webhook secrets are kept separate between TEST and LIVE.

Do not enable LIVE payment credentials or deploy until the above tests pass and the production email sender and reminder scheduler are verified.
