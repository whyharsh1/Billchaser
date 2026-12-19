
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { getUserBillingAccess } from "../../lib/billing-access";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

function renderTemplate(template: string, values: Record<string, string>) {
  return template
    .replace(/\{\{([a-z_]+)\}\}/gi, (match, key: string) => {
      const value = values[key.toLowerCase()];
      return value === undefined ? match : escapeHtml(value);
    })
    .replace(/\r?\n/g, "<br>");
}

function renderSubject(template: string, values: Record<string, string>) {
  return template.replace(/\{\{([a-z_]+)\}\}/gi, (match, key: string) => {
    const value = values[key.toLowerCase()];
    return value === undefined ? match : value.replace(/[\r\n]/g, " ");
  });
}

function renderHistoryBody(template: string, values: Record<string, string>) {
  return template.replace(/\{\{([a-z_]+)\}\}/gi, (match, key: string) => {
    const value = values[key.toLowerCase()];
    return value === undefined ? match : value;
  });
}

export async function POST(request: Request) {
  let logId: string | null = null;

  try {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is missing." },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const hasAccess = await getUserBillingAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Your free trial or subscription has ended. Choose a plan to send reminders." },
        { status: 402 }
      );
    }

    const body = await request.json();
    const invoiceId = String(body.invoiceId || "");

    if (!invoiceId) {
      return NextResponse.json(
        { error: "Invoice ID is missing." },
        { status: 400 }
      );
    }

    const { data: invoice, error: invoiceError } = await supabaseAdmin
      .from("invoices")
      .select("*")
      .eq("id", invoiceId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (invoiceError) throw invoiceError;

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice not found or access denied." },
        { status: 404 }
      );
    }

    if (!invoice.customer_email || !invoice.due_date) {
      return NextResponse.json(
        { error: "This invoice needs a customer email and due date." },
        { status: 400 }
      );
    }

    if (String(invoice.status).toLowerCase() === "paid") {
      return NextResponse.json(
        { error: "This invoice is already marked as paid." },
        { status: 400 }
      );
    }

    const { data: payments, error: paymentsError } = await supabaseAdmin
      .from("payments")
      .select("amount")
      .eq("invoice_id", invoice.id)
      .eq("user_id", user.id);

    if (paymentsError) throw paymentsError;

    const totalPaid = (payments || []).reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    );

    const totalAmount = Number(invoice.amount || 0);
    const remainingBalance = Math.max(0, totalAmount - totalPaid);

    if (remainingBalance <= 0) {
      return NextResponse.json(
        { error: "No outstanding balance remains for this invoice." },
        { status: 400 }
      );
    }

    const { data: settings, error: settingsError } = await supabaseAdmin
      .from("reminder_settings")
      .select("business_name")
      .eq("user_id", user.id)
      .maybeSingle();

    if (settingsError) throw settingsError;

    const today = new Date().toISOString().slice(0, 10);

    const templateType =
      invoice.due_date > today
        ? "before_due"
        : invoice.due_date === today
          ? "due_today"
          : "overdue";

    const { data: template, error: templateError } = await supabaseAdmin
      .from("email_templates")
      .select("subject, body, enabled")
      .eq("user_id", user.id)
      .eq("template_type", templateType)
      .maybeSingle();

    if (templateError) throw templateError;

    if (!template || !template.enabled) {
      return NextResponse.json(
        {
          error: `Your ${templateType.replace("_", " ")} email template is missing or disabled. Please enable and save it in Email Management.`,
        },
        { status: 400 }
      );
    }

    const manualType = `manual_${Date.now()}`;

    const { data: claimedLogId, error: claimError } =
      await supabaseAdmin.rpc("claim_reminder_log", {
        p_invoice_id: invoice.id,
        p_user_id: user.id,
        p_reminder_type: manualType,
        p_due_date: invoice.due_date,
        p_recipient_email: invoice.customer_email,
      });

    if (claimError) throw claimError;

    if (!claimedLogId) {
      return NextResponse.json(
        { error: "Unable to create the email activity record." },
        { status: 500 }
      );
    }

    logId = claimedLogId;

    const { data: activePaymentLink, error: paymentLinkError } = await supabaseAdmin
      .from("invoice_payment_links")
      .select("short_url")
      .eq("user_id", user.id)
      .eq("invoice_id", invoice.id)
      .in("status", ["created", "partially_paid"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (paymentLinkError) throw paymentLinkError;

    const values: Record<string, string> = {
      customer_name: String(invoice.customer_name || "Customer"),
      invoice_number: String(invoice.invoice_number || ""),
      amount: remainingBalance.toFixed(2),
      remaining_balance: remainingBalance.toFixed(2),
      invoice_amount: totalAmount.toFixed(2),
      currency: String(invoice.currency || "USD"),
      due_date: String(invoice.due_date),
      business_name: String(settings?.business_name || "BillChaser"),
    };

    const subject = renderSubject(String(template.subject), values);
    const emailBody = renderTemplate(String(template.body), values);
    const historyBody = renderHistoryBody(String(template.body), values);
    const emailHistoryBody = [
      historyBody,
      activePaymentLink?.short_url
        ? `Pay invoice securely: ${activePaymentLink.short_url}`
        : "",
    ].filter(Boolean).join("\n\n");

    const { error: historyContentError } = await supabaseAdmin
      .from("reminder_logs")
      .update({
        email_subject: subject,
        email_body: emailHistoryBody,
      })
      .eq("id", logId)
      .eq("user_id", user.id);

    if (historyContentError) throw historyContentError;

    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: "BillChaser Reminders <reminders@mail.billchaser.net>",
      to: [invoice.customer_email],
      subject,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;line-height:1.6;">
          ${emailBody}
          ${activePaymentLink?.short_url ? `
            <p style="margin:24px 0;">
              <a href="${escapeHtml(activePaymentLink.short_url)}" style="display:inline-block;background:#1b48e8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
                Pay invoice securely
              </a>
            </p>
          ` : ""}
        </div>
      `,
    });

    if (error) throw new Error(error.message);

    const { error: updateError } = await supabaseAdmin
      .from("reminder_logs")
      .update({
        status: "sent",
        resend_email_id: data?.id ?? null,
        sent_at: new Date().toISOString(),
        error_message: null,
      })
      .eq("id", logId)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Email sent but activity update failed:", updateError);
      return NextResponse.json({
        success: true,
        warning: "Email was accepted, but its activity record could not be updated.",
        id: data?.id,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Reminder email accepted by Resend.",
      id: data?.id,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unexpected email error.";

    console.error("Manual reminder error:", errorMessage);

    if (logId) {
      await supabaseAdmin
        .from("reminder_logs")
        .update({
          status: "failed",
          error_message: errorMessage,
          claimed_at: null,
        })
        .eq("id", logId)
        .eq("user_id", user.id);
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
