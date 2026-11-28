
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "../../lib/supabaseAdmin";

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

  for (const part of parts) {
    values[part.type] = part.value;
  }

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

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const apiKey = process.env.RESEND_API_KEY;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is missing." },
      { status: 500 }
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (!apiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is missing." },
      { status: 500 }
    );
  }

  try {
    const resend = new Resend(apiKey);

  const testInvoiceId = process.env.TEST_INVOICE_ID;

let invoiceQuery = supabaseAdmin
  .from("invoices")
  .select("*");

if (testInvoiceId) {
  invoiceQuery = invoiceQuery.eq("id", testInvoiceId);
}

const { data: invoices, error: invoiceError } =
  await invoiceQuery;

    if (invoiceError) throw invoiceError;

    let checked = 0;
    let sent = 0;
    let skipped = 0;
    let failed = 0;

    const settingsCache = new Map<string, any>();

    for (const invoice of invoices ?? []) {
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

      if (!settings) {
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

      const timezone = settings.timezone || "UTC";

      if (!isValidTimeZone(timezone)) {
        console.error("Invalid user time zone:", timezone);
        failed++;
        continue;
      }

      const local = getLocalDateAndTime(timezone);

     const reminderTimeValue = String(
  settings.reminder_time || "09:00"
).trim().slice(0, 5);

const reminderTime = getReminderTimeMinutes(
  reminderTimeValue
);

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
        // Atomically claim this reminder.
        // Only one scheduler run can claim it.
        const { data: logId, error: claimError } = await supabaseAdmin.rpc(
          "claim_reminder_log",
          {
            p_invoice_id: invoice.id,
            p_user_id: invoice.user_id,
            p_reminder_type: reminder.type,
            p_due_date: invoice.due_date,
            p_recipient_email: invoice.customer_email,
          }
        );

        if (claimError) {
          console.error("Reminder claim error:", claimError);
          failed++;
          continue;
        }

        // Null means another scheduler run already claimed it,
        // or this reminder was already sent.
        if (!logId) {
          skipped++;
          continue;
        }

        const safeName = escapeHtml(
          String(invoice.customer_name ?? "Customer")
        );

        const safeInvoice = escapeHtml(
          String(invoice.invoice_number ?? "")
        );

        const safeCurrency = escapeHtml(
          String(invoice.currency ?? "")
        );

        const safeDueDate = escapeHtml(String(invoice.due_date));

        try {
          const { data, error } = await resend.emails.send({
            from: "BillChaser <onboarding@resend.dev>",
            to: [invoice.customer_email],
            subject: `Payment Reminder: Invoice ${invoice.invoice_number}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                <h2>Payment Reminder</h2>
                <p>Dear ${safeName},</p>
                <p>This is a friendly reminder that your invoice is still outstanding.</p>
                <p><strong>Invoice:</strong> ${safeInvoice}</p>
                <p><strong>Amount:</strong> ${safeCurrency} ${Number(invoice.amount).toFixed(2)}</p>
                <p><strong>Due date:</strong> ${safeDueDate}</p>
                <p>This reminder is being sent ${reminder.label}.</p>
                <p>Please arrange payment at your earliest convenience.</p>
                <p>Thank you,<br />BillChaser</p>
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
    console.error("Automatic reminder error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected reminder processing error.",
      },
      { status: 500 }
    );
  }
}
