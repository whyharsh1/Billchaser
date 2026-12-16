# BillChaser customer payment account connections

BillChaser subscriptions are still billed separately by Dodo Payments. This document covers the payment gateway that each freelancer or business already uses to receive money from their own customers.

## Supported first version

- Stripe: listen for `payment_intent.succeeded`.
- Razorpay: listen for `payment.captured`.

This first version uses signed webhooks. It does **not** ask users to paste their payment account's secret API key into BillChaser. A webhook signing secret is used only to verify that an incoming notification genuinely came from the provider. BillChaser never receives, holds or routes the customer's money.

Providers and events are documented here:
- Stripe webhook signatures require the original raw request body and the `Stripe-Signature` header: https://docs.stripe.com/webhooks/signature
- Stripe payment intents emit `payment_intent.succeeded`: https://docs.stripe.com/api/events/types
- Razorpay's successful capture event is `payment.captured`: https://razorpay.com/docs/webhooks/payments/

## Connect a provider

1. In BillChaser, open **Settings → Payment Accounts**.
2. Choose Stripe or Razorpay and select **Generate webhook URL**.
3. Copy the generated workspace-specific endpoint.
4. Open the provider's developer/webhook settings and register that endpoint.
5. Select the required event:
   - Stripe: `payment_intent.succeeded`
   - Razorpay: `payment.captured`
6. Copy the webhook endpoint's signing secret from the provider.
7. Return to BillChaser, paste the webhook signing secret (not the API secret key), and choose **Enable payment sync**.

For Stripe, the endpoint signing secret normally begins with `whsec_`. For Razorpay, use the webhook secret configured for that webhook endpoint.

## Match a payment to an invoice

The most reliable approach is to include a BillChaser invoice reference in the provider payment:

- Stripe PaymentIntent metadata:
  - `billchaser_invoice_id` = the BillChaser invoice UUID, or
  - `billchaser_invoice_number` = the invoice number.
- Razorpay payment notes:
  - `billchaser_invoice_id` = the BillChaser invoice UUID, or
  - `billchaser_invoice_number` = the invoice number.

The payment description may also contain the invoice number.

If there is no explicit invoice reference, BillChaser will only match a payment by payer email and currency when exactly one open invoice matches. If none or more than one match, the payment is recorded as **Unmatched** and is not applied to an invoice automatically. This prevents a payment from being applied to the wrong customer or invoice.

## Partial and full payment behaviour

- Every successfully captured payment is stored in the invoice payment ledger with its provider payment ID.
- Provider payment IDs are unique, so a repeated webhook does not record the same money twice.
- A payment smaller than the outstanding balance changes the invoice to **Partially Paid** and reduces the remaining balance.
- Additional payments accumulate against the same invoice.
- When the cumulative paid amount reaches the invoice total, the invoice becomes **Paid**.
- Scheduled and manual reminder endpoints calculate the remaining balance from the payment ledger and skip invoices marked Paid. Partially paid invoices remain eligible for reminders for their remaining balance.

BillChaser does not treat an authorised-but-not-captured payment as money received. Only the successful payment events listed above are reconciled.

## Server encryption key

BillChaser encrypts each user's webhook signing secret before storing it. Configure `PAYMENT_WEBHOOK_ENCRYPTION_KEY` in:
- `.env.local` for local development
- `.dev.vars` for local Cloudflare preview
- Cloudflare Worker secrets for the deployed environment (or your existing `.env.cloudflare` secrets workflow)

Generate a 32-byte key in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep the value private. Do not commit it or paste it in chat. Do not change it after users have saved provider secrets unless you first decrypt and re-encrypt those stored values with a planned key rotation.

## Testing before production

Use the provider's test/sandbox mode first. Verify:
- valid signature accepted;
- invalid signature rejected;
- duplicate webhook does not duplicate a payment;
- partial payment updates only the outstanding balance;
- second payment completes the invoice and reminders stop;
- payment with an invoice ID/number that does not resolve is left unmatched;
- payment with no invoice reference and multiple open invoices stays unmatched;
- currency mismatch stays unmatched;
- disconnected integration is ignored.

Do not turn on automatic reconciliation for a provider until these scenarios pass.
