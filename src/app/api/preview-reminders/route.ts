
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { hasBillingAccess, getPrelaunchUserIds } from "../../lib/billing-access";

function getLocalDateTime(timeZone: string) {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

function daysBetween(today: string, dueDate: string) {
  const a = new Date(`${today}T00:00:00.000Z`).getTime();
  const b = new Date(`${dueDate}T00:00:00.000Z`).getTime();

  return Math.round((b - a) / 86400000);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (
    !secret ||
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const [{ data: invoices, error }, { data: subscriptions, error: subscriptionsError }] =
      await Promise.all([
        supabaseAdmin.from("invoices").select("*"),
        supabaseAdmin
          .from("billing_subscriptions")
          .select("user_id, status, trial_ends_at, current_period_end, past_due_ends_at, cancel_at_period_end"),
      ]);

    if (error) throw error;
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

    const preview = [];

    for (const invoice of invoices ?? []) {
      if (!entitledUserIds.has(invoice.user_id)) continue;
      if (String(invoice.status).toLowerCase() === "paid") continue;
      if (!invoice.customer_email || !invoice.due_date) continue;

      const { data: settings, error: settingsError } =
        await supabaseAdmin
          .from("reminder_settings")
          .select("*")
          .eq("user_id", invoice.user_id)
          .maybeSingle();

      if (settingsError) throw settingsError;
      if (!settings || !settings.enabled) continue;

      const timeZone = settings.timezone || "UTC";

      let localDateTime;

      try {
        localDateTime = getLocalDateTime(timeZone);
      } catch {
        console.error(
          `Invalid timezone for user ${invoice.user_id}:`,
          timeZone
        );
        continue;
      }

      const today = localDateTime.date;
      const localTime = localDateTime.time;
      const deliveryTime = String(
        settings.reminder_time || "09:00"
      ).slice(0, 5);

      const daysUntilDue = daysBetween(today, invoice.due_date);

      let reminderType = "";

      if (
        daysUntilDue > 0 &&
        (settings.days_before_due ?? []).includes(daysUntilDue)
      ) {
        reminderType = `before_${daysUntilDue}_days`;
      } else if (
        daysUntilDue === 0 &&
        settings.on_due_date
      ) {
        reminderType = "on_due_date";
      } else if (
        daysUntilDue < 0 &&
        (settings.days_after_due ?? []).includes(
          Math.abs(daysUntilDue)
        )
      ) {
        reminderType = `after_${Math.abs(daysUntilDue)}_days`;
      }

      if (!reminderType) continue;

      const { data: existingLog, error: logError } =
        await supabaseAdmin
          .from("reminder_logs")
          .select("id")
          .eq("invoice_id", invoice.id)
          .eq("reminder_type", reminderType)
          .eq("due_date", invoice.due_date)
          .eq("status", "sent")
          .maybeSingle();

      if (logError) throw logError;
      if (existingLog) continue;

      const deliveryTimeReached = localTime >= deliveryTime;

      preview.push({
        invoice_number: invoice.invoice_number,
        customer_email: invoice.customer_email,
        due_date: invoice.due_date,
        reminder_type: reminderType,
        days_until_due: daysUntilDue,
        timezone: timeZone,
        local_date: today,
        local_time: localTime,
        scheduled_delivery_time: deliveryTime,
        ready_to_send: deliveryTimeReached,
        action: deliveryTimeReached
          ? "Ready to send (preview only)"
          : `Waiting until ${deliveryTime} local time`,
      });
    }

    return NextResponse.json({
      success: true,
      dry_run: true,
      checked_at: new Date().toISOString(),
      eligible_reminders: preview.length,
      ready_to_send: preview.filter(
        (item) => item.ready_to_send
      ).length,
      waiting_for_delivery_time: preview.filter(
        (item) => !item.ready_to_send
      ).length,
      preview,
      message:
        "Preview completed. No emails were sent and no logs were created.",
    });
  } catch (error) {
    console.error("Reminder preview error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Preview failed.",
      },
      { status: 500 }
    );
  }
}
