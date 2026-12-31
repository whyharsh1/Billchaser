import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { decryptPaymentSecret, toProviderMinorUnits } from "../../../lib/payment-gateway";
import { getUserBillingAccess } from "../../../lib/billing-access";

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
    const hasAccess = await getUserBillingAccess(user.id);

    if (!hasAccess) {
      return NextResponse.json(
        {
          error: "An active subscription or free trial is required to create payment links.",
        },
        { status: 403 }
      );
    }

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
    const authorization = btoa(`${connection.api_key_id}:${apiSecret}`);

    // Reuse the current live link when its provider-side amount due still equals
    // the invoice balance. Otherwise cancel the stale link before creating another.
    const { data: openLinks, error: openLinksError } = await supabaseAdmin
      .from("invoice_payment_links")
      .select("id, provider_payment_link_id, short_url")
      .eq("user_id", user.id)
      .eq("invoice_id", invoice.id)
      .eq("connection_id", connection.id)
      .in("status", ["created", "partially_paid"])
      .order("created_at", { ascending: false });

    if (openLinksError) throw openLinksError;

    for (const openLink of openLinks || []) {
      const providerLinkResponse = await fetch(
        `https://api.razorpay.com/v1/payment_links/${encodeURIComponent(openLink.provider_payment_link_id)}`,
        { headers: { Authorization: `Basic ${authorization}` } }
      );

      if (!providerLinkResponse.ok) {
        throw new Error("Could not verify an existing Razorpay payment link. Check the connected account before creating another link.");
      }

      const providerLink = await providerLinkResponse.json() as {
        amount_due?: number;
        currency?: string;
        status?: string;
      };

      if (String(providerLink.status) === "paid") {
        return NextResponse.json({
          error: "Razorpay shows the existing payment link as paid, but BillChaser has not reconciled the payment yet. Check the Razorpay webhook configuration before creating another link.",
        }, { status: 409 });
      }

      if (
        ["created", "partially_paid"].includes(String(providerLink.status)) &&
        Number(providerLink.amount_due) < amountInMinorUnits
      ) {
        // Provider balance is lower than BillChaser's balance, which usually means
        // a recent instalment is awaiting its webhook. Never create a larger link
        // while that captured payment is still being reconciled.
        return NextResponse.json({
          error: "Razorpay shows a recent partial payment that BillChaser has not reconciled yet. Refresh the invoice after its payment webhook is processed before creating another link.",
        }, { status: 409 });
      }

      if (
        ["created", "partially_paid"].includes(String(providerLink.status)) &&
        Number(providerLink.amount_due) === amountInMinorUnits &&
        String(providerLink.currency || "").toUpperCase() === currency
      ) {
        return NextResponse.json({
          success: true,
          paymentUrl: openLink.short_url,
          providerPaymentLinkId: openLink.provider_payment_link_id,
          amount: remaining,
          currency,
          acceptsPartialPayments: true,
          reused: true,
        });
      }

      if (["created", "partially_paid"].includes(String(providerLink.status))) {
        const cancelResponse = await fetch(
          `https://api.razorpay.com/v1/payment_links/${encodeURIComponent(openLink.provider_payment_link_id)}/cancel`,
          {
            method: "POST",
            headers: { Authorization: `Basic ${authorization}` },
          }
        );

        if (!cancelResponse.ok) {
          return NextResponse.json({
            error: "An older Razorpay payment link is still active and its amount no longer matches the invoice balance. Cancel it in Razorpay before creating a new link.",
          }, { status: 409 });
        }
      }

      const { error: closeLinkError } = await supabaseAdmin
        .from("invoice_payment_links")
        .update({ status: String(providerLink.status || "cancelled"), updated_at: new Date().toISOString() })
        .eq("id", openLink.id)
        .eq("user_id", user.id);

      if (closeLinkError) throw closeLinkError;
    }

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
