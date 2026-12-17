import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import {
  decryptPaymentSecret,
  fromProviderMinorUnits,
  verifyHmacSha256Hex,
} from "../../../../lib/payment-gateway";

type RazorpayEntity = {
  id?: string;
  amount?: number;
  currency?: string;
  status?: string;
  captured?: boolean;
  created_at?: number;
  method?: string;
  description?: string;
  invoice_number?: string;
  reference_id?: string;
  notes?: Record<string, unknown> | null;
};

type RazorpayPayload = {
  event?: string;
  payload?: {
    payment?: { entity?: RazorpayEntity };
    payment_link?: { entity?: RazorpayEntity };
    invoice?: { entity?: RazorpayEntity };
    order?: { entity?: RazorpayEntity };
  };
};

export async function POST(
  request: Request,
  context: { params: Promise<{ connectionId: string }> }
) {
  const { connectionId } = await context.params;
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!connectionId || !signature) {
    return NextResponse.json({ error: "Missing connection ID or Razorpay signature." }, { status: 400 });
  }

  try {
    const { data: connection, error: connectionError } = await supabaseAdmin
      .from("payment_gateway_connections")
      .select("id, user_id, webhook_secret_ciphertext, is_enabled")
      .eq("id", connectionId)
      .eq("provider", "razorpay")
      .maybeSingle();

    if (connectionError) throw connectionError;
    if (!connection || !connection.is_enabled) {
      return NextResponse.json({ error: "Payment gateway connection not found." }, { status: 404 });
    }

    const webhookSecret = await decryptPaymentSecret(connection.webhook_secret_ciphertext);
    const signatureValid = await verifyHmacSha256Hex(rawBody, signature, webhookSecret);
    if (!signatureValid) {
      return NextResponse.json({ error: "Invalid Razorpay webhook signature." }, { status: 401 });
    }

    let event: RazorpayPayload;
    try {
      event = JSON.parse(rawBody) as RazorpayPayload;
    } catch {
      return NextResponse.json({ error: "Invalid Razorpay webhook JSON." }, { status: 400 });
    }

    const eventType = String(event.event || "");
    const eventId =
      request.headers.get("x-razorpay-event-id") ||
      `${eventType}:${event.payload?.payment?.entity?.id || "no-payment-id"}`;

    const { data: priorEvent, error: priorEventError } = await supabaseAdmin
      .from("payment_gateway_webhook_events")
      .select("id")
      .eq("provider", "razorpay")
      .eq("provider_event_id", eventId)
      .maybeSingle();

    if (priorEventError) throw priorEventError;
    if (priorEvent) return NextResponse.json({ received: true, duplicate: true });

    const supportedEvents = new Set([
      "payment_link.paid",
      "payment_link.partially_paid",
      "invoice.paid",
      "invoice.partially_paid",
      "payment.captured",
      "order.paid",
    ]);

    if (!supportedEvents.has(eventType)) {
      const { error: ignoredInsertError } = await supabaseAdmin
        .from("payment_gateway_webhook_events")
        .insert({
          connection_id: connection.id,
          provider: "razorpay",
          provider_event_id: eventId,
          event_type: eventType || "unknown",
          provider_payment_id: null,
        });

      if (ignoredInsertError && ignoredInsertError.code !== "23505") throw ignoredInsertError;
      return NextResponse.json({ received: true, ignored: true });
    }

    const payment = event.payload?.payment?.entity;
    const paymentLink = event.payload?.payment_link?.entity;
    const razorpayInvoice = event.payload?.invoice?.entity;

    if (!payment?.id || !(payment.captured === true || payment.status === "captured")) {
      return NextResponse.json({ received: true, ignored: true, reason: "Payment is not captured." });
    }

    const notesInvoiceId =
      typeof payment.notes?.billchaser_invoice_id === "string"
        ? payment.notes.billchaser_invoice_id
        : typeof paymentLink?.notes?.billchaser_invoice_id === "string"
          ? String(paymentLink.notes.billchaser_invoice_id)
          : "";
    const referenceId = String(paymentLink?.reference_id || "");
    const invoiceNumber = String(razorpayInvoice?.invoice_number || "");
    const descriptionInvoiceNumber = payment.description?.match(/(?:invoice|inv)\\s*(?:number|no\\.?|#)?\\s*[:#-]?\\s*([a-zA-Z0-9/_-]+)/i)?.[1] || "";

    let invoice: { id: string; amount: number; currency: string; invoice_number: string } | null = null;

    // Prefer the payment-link ID mapping saved when BillChaser created the link.
    // Razorpay requires reference_id to be unique for every payment link.
    if (paymentLink?.id) {
      const { data: paymentLinkRecord, error: paymentLinkError } = await supabaseAdmin
        .from("invoice_payment_links")
        .select("invoice_id")
        .eq("provider_payment_link_id", paymentLink.id)
        .eq("connection_id", connection.id)
        .eq("user_id", connection.user_id)
        .maybeSingle();

      if (paymentLinkError) throw paymentLinkError;

      if (paymentLinkRecord?.invoice_id) {
        const { data, error } = await supabaseAdmin
          .from("invoices")
          .select("id, amount, currency, invoice_number")
          .eq("id", paymentLinkRecord.invoice_id)
          .eq("user_id", connection.user_id)
          .maybeSingle();

        if (error) throw error;
        invoice = data;
      }
    }

    // Notes-based matching for invoice and manual payment flows.
    if (!invoice && notesInvoiceId) {
      const { data, error } = await supabaseAdmin
        .from("invoices")
        .select("id, amount, currency, invoice_number")
        .eq("id", notesInvoiceId)
        .eq("user_id", connection.user_id)
        .maybeSingle();

      if (error) throw error;
      invoice = data;
    }

    // Backward compatibility for old links that used the invoice UUID as reference_id.
    if (!invoice && referenceId) {
      const { data, error } = await supabaseAdmin
        .from("invoices")
        .select("id, amount, currency, invoice_number")
        .eq("id", referenceId)
        .eq("user_id", connection.user_id)
        .maybeSingle();

      if (error) throw error;
      invoice = data;
    }

    const possibleInvoiceNumber = invoiceNumber || descriptionInvoiceNumber || referenceId;
    if (!invoice && possibleInvoiceNumber) {
      const { data, error } = await supabaseAdmin
        .from("invoices")
        .select("id, amount, currency, invoice_number")
        .eq("invoice_number", possibleInvoiceNumber)
        .eq("user_id", connection.user_id)
        .maybeSingle();

      if (error) throw error;
      invoice = data;
    }

    if (!invoice) {
      // Do not guess a match using only amount or customer name; that can pay the wrong invoice.
      console.warn("Razorpay payment could not be matched to a BillChaser invoice.", {
        connectionId,
        eventType,
        paymentId: payment.id,
        referenceId,
      });

      const { error: unmatchedInsertError } = await supabaseAdmin
        .from("payment_gateway_webhook_events")
        .insert({
          connection_id: connection.id,
          provider: "razorpay",
          provider_event_id: eventId,
          event_type: eventType,
          provider_payment_id: payment.id,
        });

      if (unmatchedInsertError && unmatchedInsertError.code !== "23505") throw unmatchedInsertError;

      return NextResponse.json({ received: true, unmatched: true });
    }

    const currency = String(payment.currency || invoice.currency || "INR").toUpperCase();
    const amount = fromProviderMinorUnits(Number(payment.amount || 0), currency);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Razorpay returned an invalid captured payment amount.");
    }

    const createdAt = Number(payment.created_at || 0);
    const paymentDate = createdAt > 0
      ? new Date(createdAt * 1000).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const { data: paymentRecordId, error: paymentRecordError } = await supabaseAdmin.rpc(
      "record_provider_invoice_payment",
      {
        p_user_id: connection.user_id,
        p_invoice_id: invoice.id,
        p_amount: amount,
        p_currency: currency,
        p_payment_date: paymentDate,
        p_payment_method: payment.method ? `Razorpay · ${payment.method}` : "Razorpay",
        p_reference: payment.id,
        p_notes: `Automatically reconciled from Razorpay event ${eventType}.`,
        p_provider: "razorpay",
        p_provider_payment_id: payment.id,
      }
    );

    if (paymentRecordError) throw paymentRecordError;

    if (paymentLink?.id) {
      const linkStatus = paymentLink.status || (eventType === "payment_link.paid" ? "paid" : "partially_paid");
      const { error: linkUpdateError } = await supabaseAdmin
        .from("invoice_payment_links")
        .update({ status: linkStatus, updated_at: new Date().toISOString() })
        .eq("provider_payment_link_id", paymentLink.id)
        .eq("user_id", connection.user_id);

      if (linkUpdateError) console.error("Could not update Razorpay link status:", linkUpdateError);
    }

    const { error: eventInsertError } = await supabaseAdmin
      .from("payment_gateway_webhook_events")
      .insert({
        connection_id: connection.id,
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: eventType,
        provider_payment_id: payment.id,
      });

    if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;

    return NextResponse.json({
      received: true,
      processed: true,
      invoiceId: invoice.id,
      paymentRecordId,
      amount,
      currency,
    });
  } catch (error) {
    console.error("Razorpay webhook processing error:", error);
    return NextResponse.json(
      { error: "Razorpay webhook processing failed." },
      { status: 500 }
    );
  }
}
