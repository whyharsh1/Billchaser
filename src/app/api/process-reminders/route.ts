
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Resend } from "resend";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { hasBillingAccess, getPrelaunchUserIds } from "../../lib/billing-access";
import { renderBillChaserEmail } from "../../lib/email-branding";

type ReminderRuntimeEnv = {
  CRON_SECRET?: string;
  RESEND_API_KEY?: string;
  TEST_INVOICE_ID?: string;
  BILLCHASER_ENV?: string;
};

function getReminderRuntimeEnv(): ReminderRuntimeEnv {
  try {
    return getCloudflareContext().env as unknown as ReminderRuntimeEnv;
  } catch {
    // Keep local Next.js development compatible when no Worker context exists.
    return {
      CRON_SECRET: process.env.CRON_SECRET,
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      TEST_INVOICE_ID: process.env.TEST_INVOICE_ID,
    };
  }
}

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

function getLocalDateAndTime(timezone: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(new Date());
  const values: Record<string, string> = {};

  for (const part of parts) values[part.type] = part.value;

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function daysBetween(today: string, dueDate: string) {
  const todayTime = new Date(`${today}T00:00:00.000Z`).getTime();
  const dueTime = new Date(`${dueDate}T00:00:00.000Z`).getTime();
  return Math.round((dueTime - todayTime) / 86400000);
}

function isValidTimeZone(timezone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function getReminderTimeMinutes(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getTemplateType(reminderType: string) {
  if (reminderType.startsWith("before_")) return "before_due";
  if (reminderType === "on_due_date") return "due_today";
  if (reminderType.startsWith("after_")) return "overdue";
  return null;
}

function renderBody(template: string, values: Record<string, string>) {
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

export async function GET(request: Request) {
  const runtimeEnv = getReminderRuntimeEnv();
  const cronSecret = runtimeEnv.CRON_SECRET || process.env.CRON_SECRET;
  const apiKey = runtimeEnv.RESEND_API_KEY || process.env.RESEND_API_KEY;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is missing." },
      { status: 500 }
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!apiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is missing." },
      { status: 500 }
    );
  }

  try {
    const resend = new Resend(apiKey);
    const testInvoiceId = runtimeEnv.TEST_INVOICE_ID || process.env.TEST_INVOICE_ID;

    let invoiceQuery = supabaseAdmin.from("invoices").select("*");

    if (testInvoiceId) {
      invoiceQuery = invoiceQuery.eq("id", testInvoiceId);
    }

    const { data: invoices, error: invoiceError } = await invoiceQuery;
    if (invoiceError) throw invoiceError;

    // Service-role queries bypass RLS, so automatic email runs must independently
    // exclude workspaces whose trial or paid period has ended.
    const { data: subscriptions, error: subscriptionsError } = await supabaseAdmin
      .from("billing_subscriptions")
      .select("user_id, status, trial_ends_at, current_period_end, past_due_ends_at, cancel_at_period_end");
    if (subscriptionsError) throw subscriptionsError;

    const prelaunchUserIds = await getPrelaunchUserIds();

    const entitledUserIds = new Set(
      (subscriptions || [])
        .filter((subscription) => hasBillingAccess(subscription))
        .map((subscription) => subscription.user_id)
    );

    for (const userId of prelaunchUserIds) {
      entitledUserIds.add(userId);
    }

    let checked = 0;
    let sent = 0;
    let skipped = 0;
    let failed = 0;

    const settingsCache = new Map<string, any>();
    const templatesCache = new Map<string, any[]>();

    for (const invoice of invoices ?? []) {
      if (!entitledUserIds.has(invoice.user_id)) {
        skipped++;
        continue;
      }
      if (String(invoice.status).toLowerCase() === "paid") {
        skipped++;
        continue;
      }

      if (!invoice.customer_email || !invoice.due_date) {
        skipped++;
        continue;
      }

      checked++;

      let settings = settingsCache.get(invoice.user_id);

      if (!settingsCache.has(invoice.user_id)) {
        const { data, error } = await supabaseAdmin
          .from("reminder_settings")
          .select("*")
          .eq("user_id", invoice.user_id)
          .maybeSingle();

        if (error) {
          console.error("Settings error:", error);
          failed++;
          continue;
        }

        settings = data;
        settingsCache.set(invoice.user_id, settings);
      }

      if (!settings || !settings.enabled) {
        skipped++;
        continue;
      }

      let templates = templatesCache.get(invoice.user_id);

      if (!templatesCache.has(invoice.user_id)) {
        const { data, error } = await supabaseAdmin
          .from("email_templates")
          .select("template_type, subject, body, enabled")
          .eq("user_id", invoice.user_id);

        if (error) {
          console.error("Email templates error:", error);
          failed++;
          continue;
        }

        templates = data ?? [];
        templatesCache.set(invoice.user_id, templates);
      }

      const timezone = settings.timezone || "UTC";

      if (!isValidTimeZone(timezone)) {
        console.error("Invalid user time zone:", timezone);
        failed++;
        continue;
      }

      const local = getLocalDateAndTime(timezone);

      const reminderTimeValue = String(settings.reminder_time || "09:00")
        .trim()
        .slice(0, 5);

      const reminderTime = getReminderTimeMinutes(reminderTimeValue);

      if (reminderTime === null) {
        console.error("Invalid reminder delivery time.");
        failed++;
        continue;
      }

      if (local.minutes < reminderTime) {
        skipped++;
        continue;
      }

      const daysUntilDue = daysBetween(local.date, invoice.due_date);
      const reminders: { type: string; label: string }[] = [];

      const beforeDays = Array.isArray(settings.days_before_due)
        ? settings.days_before_due
        : [];

      const afterDays = Array.isArray(settings.days_after_due)
        ? settings.days_after_due
        : [];

      if (daysUntilDue > 0 && beforeDays.includes(daysUntilDue)) {
        reminders.push({
          type: `before_${daysUntilDue}_days`,
          label: `${daysUntilDue} day(s) before the due date`,
        });
      }

      if (daysUntilDue === 0 && settings.on_due_date) {
        reminders.push({
          type: "on_due_date",
          label: "on the due date",
        });
      }

      if (daysUntilDue < 0 && afterDays.includes(Math.abs(daysUntilDue))) {
        reminders.push({
          type: `after_${Math.abs(daysUntilDue)}_days`,
          label: `${Math.abs(daysUntilDue)} day(s) after the due date`,
        });
      }

      for (const reminder of reminders) {
        const { data: latestInvoice, error: latestInvoiceError } =
          await supabaseAdmin
            .from("invoices")
            .select("status, amount, currency")
            .eq("id", invoice.id)
            .eq("user_id", invoice.user_id)
            .maybeSingle();

        if (latestInvoiceError) {
          console.error("Latest invoice check failed:", latestInvoiceError);
          failed++;
          continue;
        }

        if (!latestInvoice) {
          skipped++;
          break;
        }

        if (String(latestInvoice.status).toLowerCase() === "paid") {
          skipped++;
          break;
        }

        const templateType = getTemplateType(reminder.type);
        const template = templates?.find(
          (item) => item.template_type === templateType
        );

        // Do not send a reminder when its template is disabled.
        if (!template || !template.enabled) {
          skipped++;
          continue;
        }

        // Recalculate the balance before claiming a reminder. A fully-paid invoice
        // must not create another reminder log or enter the email-sending path.
        const { data: payments, error: paymentsError } = await supabaseAdmin
          .from("payments")
          .select("amount")
          .eq("invoice_id", invoice.id)
          .eq("user_id", invoice.user_id);

        if (paymentsError) {
          console.error("Payment balance check failed:", paymentsError);
          failed++;
          continue;
        }

        const totalPaid = (payments ?? []).reduce(
          (sum, payment) => sum + Number(payment.amount || 0),
          0
        );
        const totalAmount = Number(latestInvoice.amount || 0);
        const remainingBalance = Math.max(0, totalAmount - totalPaid);

        if (remainingBalance <= 0.000001) {
          skipped++;
          continue;
        }

        const { data: logId, error: claimError } =
          await supabaseAdmin.rpc("claim_reminder_log", {
            p_invoice_id: invoice.id,
            p_user_id: invoice.user_id,
            p_reminder_type: reminder.type,
            p_due_date: invoice.due_date,
            p_recipient_email: invoice.customer_email,
          });

        if (claimError) {
          console.error("Reminder claim error:", claimError);
          failed++;
          continue;
        }

        if (!logId) {
          skipped++;
          continue;
        }

        try {
          const { data: activePaymentLink, error: paymentLinkError } = await supabaseAdmin
            .from("invoice_payment_links")
            .select("short_url")
            .eq("user_id", invoice.user_id)
            .eq("invoice_id", invoice.id)
            .in("status", ["created", "partially_paid"])
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (paymentLinkError) throw paymentLinkError;

          const values: Record<string, string> = {
            customer_name: String(invoice.customer_name ?? "Customer"),
            invoice_number: String(invoice.invoice_number ?? ""),
            due_date: String(invoice.due_date),
            currency: String(latestInvoice.currency ?? invoice.currency ?? ""),
            remaining_balance: remainingBalance.toFixed(2),
            amount: remainingBalance.toFixed(2),
            invoice_amount: totalAmount.toFixed(2),
            business_name: String(settings.business_name || "BillChaser"),
          };

          const subject = renderSubject(
            String(template.subject || "Payment reminder"),
            values
          );

          const templateBody = String(
            template.body || "Please arrange payment for your outstanding balance."
          );
          const body = renderBody(templateBody, values);
          const historyBody = renderHistoryBody(templateBody, values);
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
            .eq("user_id", invoice.user_id);

          if (historyContentError) throw historyContentError;

          const { data, error } = await resend.emails.send({
            from: "BillChaser Reminders <reminders@mail.billchaser.net>",
            to: [invoice.customer_email],
            subject,
            html: renderBillChaserEmail(`
                ${body}
                ${activePaymentLink?.short_url ? `
                  <p style="margin:24px 0;">
                    <a href="${escapeHtml(activePaymentLink.short_url)}" style="display:inline-block;background:#1b48e8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
                      Pay invoice securely
                    </a>
                  </p>
                ` : ""}
            `),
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
            .eq("id", logId);

          if (updateError) {
            console.error("Email sent but log update failed:", updateError);
            failed++;
            continue;
          }

          sent++;
        } catch (emailError) {
          const errorMessage =
            emailError instanceof Error
              ? emailError.message
              : "Unknown email error";

          await supabaseAdmin
            .from("reminder_logs")
            .update({
              status: "failed",
              error_message: errorMessage,
              claimed_at: null,
            })
            .eq("id", logId);

          console.error("Reminder sending failed:", errorMessage);
          failed++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      checked,
      sent,
      skipped,
      failed,
      message: "Reminder processing completed.",
    });
  } catch (error) {
    const errorObject =
      error && typeof error === "object"
        ? (error as {
            name?: string;
            message?: string;
            code?: string;
            details?: string;
            hint?: string;
          })
        : null;

    const diagnostic = {
      name: errorObject?.name ?? (error instanceof Error ? error.name : "UnknownError"),
      message:
        errorObject?.message ??
        (error instanceof Error ? error.message : String(error)),
      code: errorObject?.code ?? null,
      details: errorObject?.details ?? null,
      hint: errorObject?.hint ?? null,
    };

    console.error("Automatic reminder error details:", JSON.stringify(diagnostic));

    const isPreview =
      runtimeEnv.BILLCHASER_ENV === "preview" ||
      process.env.BILLCHASER_ENV === "preview";

    return NextResponse.json(
      {
        error: "Automatic reminder processing failed.",
        ...(isPreview ? { diagnostic } : {}),
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
