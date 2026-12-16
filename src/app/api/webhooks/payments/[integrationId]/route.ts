import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import { decryptWebhookSecret, extractInvoiceReference, toMajorCurrencyUnits, verifyHmacSha256Hex, verifyStripeSignature } from "../../../../lib/payment-provider";

export const runtime = "nodejs";

type PaymentEvent = {
  eventId: string;
  eventType: string;
  paymentId: string;
  amount: number;
  currency: string;
  email?: string | null;
  reference: { invoiceId?: string; invoiceNumber?: string };
  paidAt?: string;
  raw: unknown;
};

function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? value as Record<string, any> : {};
}

function parseStripeEvent(body: Record<string, any>): PaymentEvent | null {
  if (body.type !== "payment_intent.succeeded") return null;
  const object = asObject(body.data?.object);
  const currency = String(object.currency || "").toUpperCase();
  const amountMinor = Number(object.amount_received ?? object.amount);
  if (!object.id || !currency || !Number.isFinite(amountMinor) || amountMinor <= 0) return null;
  return {
    eventId: String(body.id || ""),
    eventType: String(body.type),
    paymentId: String(object.id),
    amount: toMajorCurrencyUnits(amountMinor, currency),
    currency,
    email: object.receipt_email || object.metadata?.customer_email || null,
    reference: extractInvoiceReference(object.metadata, object.description),
    paidAt: body.created ? new Date(Number(body.created) * 1000).toISOString() : new Date().toISOString(),
    raw: body,
  };
}

function getRazorpayNotes(notes: unknown): Record<string, unknown> {
  if (Array.isArray(notes)) {
    return Object.fromEntries(notes.map((entry) => {
      const item = asObject(entry);
      return [String(item.name || item.key || ""), item.value];
    }).filter(([key]) => Boolean(key)));
  }
  return asObject(notes);
}

function parseRazorpayEvent(body: Record<string, any>, eventId: string | null): PaymentEvent | null {
  if (body.event !== "payment.captured") return null;
  const payment = asObject(body.payload?.payment?.entity);
  const currency = String(payment.currency || "").toUpperCase();
  const amountMinor = Number(payment.amount);
  if (!payment.id || !currency || !Number.isFinite(amountMinor) || amountMinor <= 0) return null;
  const notes = getRazorpayNotes(payment.notes);
  const reference = extractInvoiceReference(notes, payment.description);
  if (!reference.invoiceId && !reference.invoiceNumber && typeof notes.billchaser_invoice_id === "string") {
    reference.invoiceId = notes.billchaser_invoice_id;
  }
  return {
    eventId: eventId || String(payment.id),
    eventType: String(body.event),
    paymentId: String(payment.id),
    amount: toMajorCurrencyUnits(amountMinor, currency),
    currency,
    email: payment.email || null,
    reference,
    paidAt: payment.created_at ? new Date(Number(payment.created_at) * 1000).toISOString() : new Date().toISOString(),
    raw: body,
  };
}

async function findInvoice(userId: string, event: PaymentEvent) {
  const selection = "id, invoice_number, amount, amount_paid, currency, status";

  // An explicit invoice reference must resolve exactly. Never fall back to a
  // different invoice based only on payer email when a supplied reference is bad.
  if (event.reference.invoiceId) {
    const { data, error } = await supabaseAdmin
      .from("invoices")
      .select(selection)
      .eq("user_id", userId)
      .eq("id", event.reference.invoiceId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  if (event.reference.invoiceNumber) {
    const { data, error } = await supabaseAdmin
      .from("invoices")
      .select(selection)
      .eq("user_id", userId)
      .eq("invoice_number", event.reference.invoiceNumber)
      .limit(2);
    if (error) throw error;
    return data?.length === 1 ? data[0] : null;
  }

  // Email fallback is permitted only when there is exactly one open invoice
  // for this payer and currency. Ambiguous payments remain unmatched for review.
  if (event.email) {
    const { data, error } = await supabaseAdmin
      .from("invoices")
      .select(selection)
      .eq("user_id", userId)
      .ilike("customer_email", event.email)
      .eq("currency", event.currency)
      .neq("status", "Paid")
      .limit(2);
    if (error) throw error;
    return data?.length === 1 ? data[0] : null;
  }

  return null;
}

export async function POST(request: Request, context: { params: Promise<{ integrationId: string }> }) {
  const { integrationId } = await context.params;
  const rawBody = await request.text();

  try {
    const { data: integration, error } = await supabaseAdmin
      .from("payment_integrations")
      .select("id, user_id, provider, encrypted_webhook_secret, is_active")
      .eq("id", integrationId)
      .maybeSingle();
    if (error) throw error;
    if (!integration || !integration.is_active) return NextResponse.json({ error: "Payment integration not found or inactive." }, { status: 404 });

    const secret = await decryptWebhookSecret(integration.encrypted_webhook_secret);
    let verified = false;
    let parsedBody: Record<string, any>;

    try { parsedBody = JSON.parse(rawBody) as Record<string, any>; }
    catch { return NextResponse.json({ error: "Invalid webhook JSON." }, { status: 400 }); }

    let paymentEvent: PaymentEvent | null = null;
    if (integration.provider === "stripe") {
      const signature = request.headers.get("stripe-signature");
      verified = await verifyStripeSignature(rawBody, signature, secret);
      if (verified) paymentEvent = parseStripeEvent(parsedBody);
    } else if (integration.provider === "razorpay") {
      const signature = request.headers.get("x-razorpay-signature") || "";
      verified = await verifyHmacSha256Hex(secret, rawBody, signature);
      if (verified) paymentEvent = parseRazorpayEvent(parsedBody, request.headers.get("x-razorpay-event-id"));
    }

    if (!verified) return NextResponse.json({ error: "Webhook signature verification failed." }, { status: 400 });
    const eventId = paymentEvent?.eventId || parsedBody.id || request.headers.get("x-razorpay-event-id") || crypto.randomUUID();
    const eventType = paymentEvent?.eventType || String(parsedBody.type || parsedBody.event || "unknown");

    const { data: prior, error: priorError } = await supabaseAdmin
      .from("payment_webhook_events").select("id")
      .eq("integration_id", integration.id).eq("provider_event_id", String(eventId)).maybeSingle();
    if (priorError) throw priorError;
    if (prior) return NextResponse.json({ received: true, duplicate: true });

    if (!paymentEvent) {
      const { error: ignoredError } = await supabaseAdmin.from("payment_webhook_events").insert({
        integration_id: integration.id, user_id: integration.user_id, provider: integration.provider,
        provider_event_id: String(eventId), event_type: eventType, processing_status: "ignored", payload: parsedBody, processed_at: new Date().toISOString()
      });
      if (ignoredError && ignoredError.code !== "23505") throw ignoredError;
      return NextResponse.json({ received: true, ignored: true });
    }

    const invoice = await findInvoice(integration.user_id, paymentEvent);
    if (!invoice) {
      const { error: unmatchedError } = await supabaseAdmin.from("payment_webhook_events").insert({
        integration_id: integration.id, user_id: integration.user_id, provider: integration.provider,
        provider_event_id: String(eventId), event_type: eventType, provider_payment_id: paymentEvent.paymentId,
        amount: paymentEvent.amount, currency: paymentEvent.currency, processing_status: "unmatched",
        processing_message: "No unique invoice match. Add the BillChaser invoice ID or invoice number to payment metadata/notes/description, or ensure only one open invoice exists for the payer email and currency.",
        payload: parsedBody, processed_at: new Date().toISOString()
      });
      if (unmatchedError && unmatchedError.code !== "23505") throw unmatchedError;
      return NextResponse.json({ received: true, unmatched: true });
    }

    if (String(invoice.currency).toUpperCase() !== paymentEvent.currency) {
      const { error: mismatchError } = await supabaseAdmin.from("payment_webhook_events").insert({
        integration_id: integration.id, user_id: integration.user_id, provider: integration.provider,
        provider_event_id: String(eventId), event_type: eventType, provider_payment_id: paymentEvent.paymentId,
        invoice_id: invoice.id, amount: paymentEvent.amount, currency: paymentEvent.currency,
        processing_status: "unmatched", processing_message: "Payment currency does not match the invoice currency.",
        payload: parsedBody, processed_at: new Date().toISOString()
      });
      if (mismatchError && mismatchError.code !== "23505") throw mismatchError;
      return NextResponse.json({ received: true, unmatched: true });
    }

    const { data: result, error: applyError } = await supabaseAdmin.rpc("billchaser_record_external_payment", {
      p_user_id: integration.user_id,
      p_invoice_id: invoice.id,
      p_provider: integration.provider,
      p_provider_payment_id: paymentEvent.paymentId,
      p_amount: paymentEvent.amount,
      p_currency: paymentEvent.currency,
      p_external_reference: paymentEvent.reference.invoiceNumber || paymentEvent.reference.invoiceId || null,
      p_paid_at: paymentEvent.paidAt || new Date().toISOString()
    });
    if (applyError) throw applyError;

    const { error: eventError } = await supabaseAdmin.from("payment_webhook_events").insert({
      integration_id: integration.id, user_id: integration.user_id, provider: integration.provider,
      provider_event_id: String(eventId), event_type: eventType, provider_payment_id: paymentEvent.paymentId,
      invoice_id: invoice.id, amount: paymentEvent.amount, currency: paymentEvent.currency,
      processing_status: "applied", processing_message: JSON.stringify(result), payload: parsedBody,
      processed_at: new Date().toISOString()
    });
    if (eventError && eventError.code !== "23505") throw eventError;

    return NextResponse.json({ received: true, applied: true, invoiceId: invoice.id, reconciliation: result });
  } catch (error) {
    console.error("Payment webhook processing error:", error);
    return NextResponse.json({ error: "Payment webhook processing failed." }, { status: 500 });
  }
}
