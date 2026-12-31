import { Resend } from "resend";
import { supabaseAdmin } from "./supabaseAdmin";

export async function sendBillingReconciliationAlert(
  subscriptionId: string
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  const recipient =
    process.env.BILLING_ALERT_EMAIL?.trim();

  const environment =
    process.env.BILLCHASER_ENV;

  if (
    !apiKey ||
    !recipient ||
    !["production", "staging"].includes(
      environment ?? ""
    )
  ) {
    console.error(
      "Billing reconciliation alerts are not configured."
    );

    return false;
  }

  const { data: alert, error: lookupError } =
    await supabaseAdmin
      .from("billing_trial_reconciliation")
      .select(
        "dodo_subscription_id, user_id, reason, status, alert_sent_at, alert_attempt_count, alert_last_attempt_at"
      )
      .eq("dodo_subscription_id", subscriptionId)
      .maybeSingle();

  if (lookupError) throw lookupError;

  if (
    !alert ||
    alert.alert_sent_at ||
    !["pending", "manual_review"].includes(
      alert.status
    )
  ) {
    return false;
  }

  const retryDelayMs = 5 * 60 * 1000;

  if (
    alert.alert_last_attempt_at &&
    Date.now() -
      Date.parse(alert.alert_last_attempt_at) <
      retryDelayMs
  ) {
    return false;
  }

  const { data: claimed, error: claimError } =
    await supabaseAdmin
      .from("billing_trial_reconciliation")
      .update({
        alert_attempt_count:
          alert.alert_attempt_count + 1,
        alert_last_attempt_at:
          new Date().toISOString(),
      })
      .eq("dodo_subscription_id", subscriptionId)
      .eq(
        "alert_attempt_count",
        alert.alert_attempt_count
      )
      .is("alert_sent_at", null)
      .in("status", ["pending", "manual_review"])
      .select("dodo_subscription_id")
      .maybeSingle();

  if (claimError) throw claimError;
  if (!claimed) return false;

  try {
    const resend = new Resend(apiKey);

    const { data, error } =
      await resend.emails.send(
        {
          from:
            "BillChaser Billing <reminders@mail.billchaser.net>",
          to: [recipient],
          subject:
            `[${environment}] BillChaser billing review required`,
          text: [
            "A subscription requires merchant reconciliation.",
            "",
            `Environment: ${environment}`,
            `Subscription: ${subscriptionId}`,
            `User ID: ${alert.user_id}`,
            `Reason: ${alert.reason}`,
            "",
            "Review this subscription in Dodo Payments.",
            "Verify payment status and future billing.",
            "Quarantine does not automatically cancel billing.",
          ].join("\n"),
        },
        {
          idempotencyKey:
            `billing-alert-${environment}-${subscriptionId}`,
        }
      );

    if (error || !data?.id) {
      throw new Error(
        error?.message || "Email ID was not returned."
      );
    }

    const { error: updateError } =
      await supabaseAdmin
        .from("billing_trial_reconciliation")
        .update({
          alert_sent_at: new Date().toISOString(),
          alert_email_id: data.id,
          alert_last_error: null,
        })
        .eq("dodo_subscription_id", subscriptionId)
        .is("alert_sent_at", null);

    if (updateError) throw updateError;

    return true;
  } catch (error) {
    const { error: recordError } =
      await supabaseAdmin
        .from("billing_trial_reconciliation")
        .update({
          alert_last_error:
            "Merchant notification failed; retry required.",
        })
        .eq("dodo_subscription_id", subscriptionId)
        .is("alert_sent_at", null);

    if (recordError) {
      console.error(
        "Unable to record billing alert failure."
      );
    }

    console.error(
      "Billing reconciliation alert failed:",
      subscriptionId
    );

    return false;
  }
}