import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";
import {
  decryptPaymentSecret,
  fromProviderMinorUnits,
  verifyHmacSha256Hex,
} from "../../../../lib/payment-gateway";

type RazorpayCapturedPayment = {
  payment_id?: string;
  amount?: number;
  created_at?: number;
  method?: string;
  status?: string;
};

type RazorpayPaymentLink = {
  id?: string;
  amount?: number;
  amount_paid?: number;
  amount_due?: number;
  currency?: string;
  status?: string;
  reference_id?: string;
  notes?: Record<string, unknown> | null;
  payments?: RazorpayCapturedPayment[] | null;
};

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment_link?: { entity?: RazorpayPaymentLink };
  };
};

export async function POST(
  request: Request,
  context: { params: Promise<{ connectionId: string }> }
) {
  const { connectionId } = await context.params;
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const eventId = request.headers.get("x-razorpay-event-id") || "";

  if (!connectionId || !signature || !eventId) {
    return NextResponse.json(
      { error: "Missing connection ID, Razorpay signature or event ID." },
      { status: 400 }
    );
  }

  try {
    const { data: connection, error: connectionError } = await supabaseAdmin
      .from("payment_gateway_connections")
      .select("id, user_id, api_key_id, api_secret_ciphertext, webhook_secret_ciphertext, is_enabled")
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

    let event: RazorpayWebhookPayload;
    try {
      event = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      return NextResponse.json({ error: "Invalid Razorpay webhook JSON." }, { status: 400 });
    }

    const eventType = String(event.event || "");
    const supportedEvents = new Set([
      "payment_link.paid",
      "payment_link.partially_paid",
    ]);

    if (!supportedEvents.has(eventType)) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const { data: previousEvent, error: priorEventError } = await supabaseAdmin
      .from("payment_gateway_webhook_events")
      .select("id")
      .eq("connection_id", connection.id)
      .eq("provider", "razorpay")
      .eq("provider_event_id", eventId)
      .maybeSingle();

    if (priorEventError) throw priorEventError;
    if (previousEvent) return NextResponse.json({ received: true, duplicate: true });

    const webhookPaymentLink = event.payload?.payment_link?.entity;
    const paymentLinkId = webhookPaymentLink?.id;
    if (!paymentLinkId) {
      throw new Error("Razorpay payment-link webhook did not include a payment-link ID.");
    }

    // Fetch the authoritative current link snapshot. Razorpay's Payment Link
    // entity exposes every captured instalment in payments[]; processing the
    // whole list is safe because each payment ID is idempotent in our database.
    const apiSecret = await decryptPaymentSecret(connection.api_secret_ciphertext);
    const authorization = btoa(`${connection.api_key_id}:${apiSecret}`);
    const linkResponse = await fetch(
      `https://api.razorpay.com/v1/payment_links/${encodeURIComponent(paymentLinkId)}`,
      { headers: { Authorization: `Basic ${authorization}` } }
    );

    if (!linkResponse.ok) {
      const responseText = await linkResponse.text();
      console.error("Could not fetch authoritative Razorpay payment link:", responseText.slice(0, 1000));
      throw new Error("Could not retrieve the latest Razorpay payment-link details.");
    }

    const paymentLink = await linkResponse.json() as RazorpayPaymentLink;
    if (paymentLink.status !== "paid" && paymentLink.status !== "partially_paid") {
      // This event may have raced with a newer provider state. Do not invent
      // a payment from a stale or non-paid link snapshot.
      return NextResponse.json({
        received: true,
        ignored: true,
        reason: `Current Razorpay link state is ${paymentLink.status || "unknown"}.`,
      });
    }

    const { data: linkRecord, error: linkRecordError } = await supabaseAdmin
      .from("invoice_payment_links")
      .select("invoice_id")
      .eq("provider_payment_link_id", paymentLinkId)
      .eq("connection_id", connection.id)
      .eq("user_id", connection.user_id)
      .maybeSingle();

    if (linkRecordError) throw linkRecordError;

    const invoiceIdFromNotes =
      typeof paymentLink.notes?.billchaser_invoice_id === "string"
        ? paymentLink.notes.billchaser_invoice_id
        : typeof webhookPaymentLink?.notes?.billchaser_invoice_id === "string"
          ? String(webhookPaymentLink.notes.billchaser_invoice_id)
          : "";

    const invoiceId = linkRecord?.invoice_id || invoiceIdFromNotes;
    if (!invoiceId) {
      console.error("Razorpay payment link is not mapped to a BillChaser invoice.", {
        connectionId,
        paymentLinkId,
        eventId,
      });
      // Return non-2xx so Razorpay retries after the mapping issue is fixed.
      throw new Error("Payment link could not be matched to a BillChaser invoice.");
    }

    const { data: invoice, error: invoiceError } = await supabaseAdmin
      .from("invoices")
      .select("id, amount, currency, invoice_number")
      .eq("id", invoiceId)
      .eq("user_id", connection.user_id)
      .maybeSingle();

    if (invoiceError) throw invoiceError;
    if (!invoice) {
      throw new Error("The invoice linked to this Razorpay payment does not exist in this workspace.");
    }

    const payments = Array.isArray(paymentLink.payments) ? paymentLink.payments : [];
    const capturedPayments = payments.filter(
      (item) => item.payment_id && item.status === "captured"
    );

    if (capturedPayments.length === 0) {
      // A paid/partially-paid link with no captured payment details is not
      // sufficient to write a ledger transaction. Let Razorpay retry.
      throw new Error("Razorpay has not returned captured payment details for this payment link yet.");
    }

    const currency = String(paymentLink.currency || invoice.currency || "INR").toUpperCase();
    const processedPayments: Array<{
      paymentId: string;
      paymentRecordId: string;
      amount: number;
    }> = [];

    for (const payment of capturedPayments) {
      const paymentId = String(payment.payment_id);
      const amount = fromProviderMinorUnits(Number(payment.amount || 0), currency);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error(`Razorpay returned an invalid captured amount for payment ${paymentId}.`);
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
          p_reference: paymentId,
          p_notes: `Automatically reconciled from Razorpay payment link ${paymentLinkId}.`,
          p_provider: "razorpay",
          p_provider_payment_id: paymentId,
        }
      );

      if (paymentRecordError) throw paymentRecordError;
      if (!paymentRecordId) throw new Error(`Could not save Razorpay payment ${paymentId}.`);

      processedPayments.push({
        paymentId,
        paymentRecordId,
        amount,
      });
    }

    const { error: linkUpdateError } = await supabaseAdmin
      .from("invoice_payment_links")
      .update({
        status: paymentLink.status || (eventType === "payment_link.paid" ? "paid" : "partially_paid"),
        updated_at: new Date().toISOString(),
      })
      .eq("provider_payment_link_id", paymentLinkId)
      .eq("connection_id", connection.id)
      .eq("user_id", connection.user_id);

    if (linkUpdateError) throw linkUpdateError;

    const { error: eventInsertError } = await supabaseAdmin
      .from("payment_gateway_webhook_events")
      .insert({
        connection_id: connection.id,
        provider: "razorpay",
        provider_event_id: eventId,
        event_type: eventType,
        provider_payment_id: processedPayments.map((item) => item.paymentId).join(","),
      });

    if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;

    return NextResponse.json({
      received: true,
      processed: true,
      invoiceId: invoice.id,
      paymentCount: processedPayments.length,
      payments: processedPayments,
      linkStatus: paymentLink.status,
      amountPaidByGateway: fromProviderMinorUnits(
        Number(paymentLink.amount_paid || 0),
        currency
      ),
      amountDueAtGateway: fromProviderMinorUnits(
        Number(paymentLink.amount_due || 0),
        currency
      ),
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
