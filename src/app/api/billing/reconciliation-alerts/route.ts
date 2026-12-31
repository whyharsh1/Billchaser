import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { sendBillingReconciliationAlert } from "../../../lib/billing-reconciliation-alerts";

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const environment = process.env.BILLCHASER_ENV;

  if (
    !cronSecret ||
    request.headers.get("authorization") !==
      `Bearer ${cronSecret}`
  ) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (
    environment !== "production" &&
    environment !== "staging"
  ) {
    return NextResponse.json(
      { error: "Environment not permitted." },
      { status: 403 }
    );
  }

  if (
    !process.env.RESEND_API_KEY ||
    !process.env.BILLING_ALERT_EMAIL?.trim()
  ) {
    return NextResponse.json(
      { error: "Billing alerts are not configured." },
      { status: 503 }
    );
  }

  try {
    const retryBefore = new Date(
      Date.now() - 5 * 60 * 1000
    ).toISOString();

    const { data: alerts, error } =
      await supabaseAdmin
        .from("billing_trial_reconciliation")
        .select("dodo_subscription_id")
        .is("alert_sent_at", null)
        .in("status", ["pending", "manual_review"])
        .or(
          `alert_last_attempt_at.is.null,alert_last_attempt_at.lt.${retryBefore}`
        )
        .order("alert_last_attempt_at", {
          ascending: true,
          nullsFirst: true,
        })
        .limit(10);

    if (error) throw error;

    let sent = 0;
    let notSent = 0;

    for (const alert of alerts ?? []) {
      try {
        const success =
          await sendBillingReconciliationAlert(
            alert.dodo_subscription_id
          );

        if (success) sent++;
        else notSent++;
      } catch {
        notSent++;
        console.error(
          "Billing alert retry failed:",
          alert.dodo_subscription_id
        );
      }
    }

    return NextResponse.json({
      success: notSent === 0,
      checked: alerts?.length ?? 0,
      sent,
      notSent,
    });
  } catch {
    console.error(
      "Billing reconciliation retry processor failed."
    );

    return NextResponse.json(
      { error: "Unable to process billing alerts." },
      { status: 500 }
    );
  }
}