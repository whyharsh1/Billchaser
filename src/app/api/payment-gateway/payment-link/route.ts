import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { decryptPaymentSecret, toProviderMinorUnits } from "../../../lib/payment-gateway";

async function getUser(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return null;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  return error || !user ? null : user;
}

export async function POST(request: Request) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  let body: { invoiceId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payment-link request." }, { status: 400 });
  }

  const invoiceId = String(body.invoiceId || "");
  if (!invoiceId) {
    return NextResponse.json({ error: "Invoice ID is required." }, { status: 400 });
  }

  try {
    const [{ data: connection, error: connectionError }, { data: invoice, error: invoiceError }] =
      await Promise.all([
        supabaseAdmin
          .from("payment_gateway_connections")
          .select("id, api_key_id, api_secret_ciphertext, is_enabled")
          .eq("user_id", user.id)
          .eq("provider", "razorpay")
          .maybeSingle(),
        supabaseAdmin
          .from("invoices")
          .select("id, invoice_number, customer_name, customer_email, customer_phone, amount, currency, due_date, status")
          .eq("id", invoiceId)
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

    if (connectionError) throw connectionError;
    if (invoiceError) throw invoiceError;
    if (!connection || !connection.is_enabled) {
      return NextResponse.json({ error: "Connect your Razorpay account in Settings → Payment Integrations first." }, { status: 409 });
    }
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }
    if (!invoice.customer_email) {
      return NextResponse.json({ error: "Add a customer email before creating a payment link." }, { status: 400 });
    }
    if (String(invoice.status || "").toLowerCase() === "paid") {
      return NextResponse.json({ error: "This invoice is already marked as paid." }, { status: 409 });
    }

    const { data: payments, error: paymentsError } = await supabaseAdmin
      .from("payments")
      .select("amount")
      .eq("invoice_id", invoice.id)
      .eq("user_id", user.id);
    if (paymentsError) throw paymentsError;

    const totalPaid = (payments || []).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const remaining = Math.max(0, Number(invoice.amount || 0) - totalPaid);
    if (remaining <= 0.000001) {
      return NextResponse.json({ error: "This invoice has no outstanding balance." }, { status: 409 });
    }

    const currency = String(invoice.currency || "INR").toUpperCase();
    const amountInMinorUnits = toProviderMinorUnits(remaining, currency);
    if (!Number.isSafeInteger(amountInMinorUnits) || amountInMinorUnits <= 0) {
      return NextResponse.json({ error: "The remaining balance cannot be represented for this currency." }, { status: 400 });
    }

    const apiSecret = await decryptPaymentSecret(connection.api_secret_ciphertext);
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://www.billchaser.net").replace(/\/$/, "");
    const authorization = btoa(`${connection.api_key_id}:${apiSecret}`);
    // Razorpay requires every Payment Link reference_id to be unique (max 40 chars).
    const referenceId = crypto.randomUUID();

    const razorpayResponse = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authorization}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInMinorUnits,
        currency,
        accept_partial: true,
        first_min_partial_amount: Math.min(amountInMinorUnits, toProviderMinorUnits(1, currency)),
        reference_id: referenceId,
        description: `Payment for BillChaser invoice ${invoice.invoice_number}`,
        customer: {
          name: invoice.customer_name,
          email: invoice.customer_email,
          ...(invoice.customer_phone ? { contact: invoice.customer_phone } : {}),
        },
        notify: { sms: false, email: false },
        reminder_enable: false,
        callback_url: `${appUrl}/invoices/${invoice.id}/details`,
        callback_method: "get",
        notes: {
          billchaser_invoice_id: invoice.id,
          billchaser_invoice_number: invoice.invoice_number,
          billchaser_payment_reference: referenceId,
          billchaser_user_id: user.id,
        },
      }),
    });

    const razorpayData = await razorpayResponse.json() as {
      id?: string;
      short_url?: string;
      status?: string;
      error?: { description?: string; reason?: string };
    };

    if (!razorpayResponse.ok || !razorpayData.id || !razorpayData.short_url) {
      console.error("Razorpay payment-link error:", razorpayData);
      return NextResponse.json({
        error: razorpayData.error?.description || "Razorpay could not create the payment link.",
      }, { status: 502 });
    }

    const { error: saveError } = await supabaseAdmin
      .from("invoice_payment_links")
      .insert({
        user_id: user.id,
        invoice_id: invoice.id,
        connection_id: connection.id,
        provider: "razorpay",
        provider_payment_link_id: razorpayData.id,
        reference_id: referenceId,
        short_url: razorpayData.short_url,
        amount: remaining,
        currency,
        status: razorpayData.status || "created",
      });

    if (saveError) {
      console.error("Payment link created but could not be stored:", saveError);
      return NextResponse.json({
        success: true,
        paymentUrl: razorpayData.short_url,
        warning: "The Razorpay link was created, but its activity record could not be saved. The webhook will still match using the invoice reference.",
      });
    }

    return NextResponse.json({
      success: true,
      paymentUrl: razorpayData.short_url,
      providerPaymentLinkId: razorpayData.id,
      referenceId,
      amount: remaining,
      currency,
      acceptsPartialPayments: true,
    });
  } catch (error) {
    console.error("Create Razorpay payment link error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create a Razorpay payment link." },
      { status: 500 }
    );
  }
}
