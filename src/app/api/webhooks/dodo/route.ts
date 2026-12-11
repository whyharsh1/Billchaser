import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { getDodoClient } from "../../../lib/dodo";
import { BILLING_CONFIG, type BillingPlan } from "../../../lib/billing";

type DodoSubscriptionPayload = {
  subscription_id?: string;
  id?: string;
  product_id?: string;
  status?: string;
  trial_period_days?: number;
  next_billing_date?: string | null;
  previous_billing_date?: string | null;
  created_at?: string;
  cancel_at_next_billing_date?: boolean;
  currency?: string;
  customer?: {
    customer_id?: string;
    email?: string;
    name?: string;
  };
  metadata?: Record<string, string | number | boolean | null>;
  past_due_ends_at?: string | null;
};

function isPlan(value: unknown): value is BillingPlan {
  return value === "monthly" || value === "annual";
}

function mapDodoStatus(eventType: string, providerStatus?: string) {
  if (eventType === "subscription.cancelled" || providerStatus === "cancelled") return "canceled";
  if (
    eventType === "subscription.expired" ||
    eventType === "subscription.failed" ||
    providerStatus === "failed" ||
    providerStatus === "expired"
  ) return "expired";
  if (
    eventType === "subscription.on_hold" ||
    eventType === "subscription.past_due" ||
    providerStatus === "on_hold" ||
    providerStatus === "past_due"
  ) return "past_due";
  if (eventType === "subscription.paused" || providerStatus === "paused") return "expired";
  if (providerStatus === "pending") return "inactive";
  if (
    ["subscription.active", "subscription.renewed", "subscription.unpaused", "subscription.plan_changed"].includes(eventType) ||
    providerStatus === "active"
  ) return "active";
  return "inactive";
}

function isSubscriptionEvent(type: string) {
  return [
    "subscription.active",
    "subscription.updated",
    "subscription.renewed",
    "subscription.on_hold",
    "subscription.past_due",
    "subscription.paused",
    "subscription.unpaused",
    "subscription.cancelled",
    "subscription.failed",
    "subscription.expired",
    "subscription.plan_changed",
  ].includes(type);
}

async function markCheckoutAttemptFailed(
  userId: string,
  productId: string,
  attemptId?: string
) {
  let query = supabaseAdmin
    .from("billing_checkout_attempts")
    .update({ status: "failed", updated_at: new Date().toISOString() });

  if (attemptId) {
    query = query.eq("id", attemptId);
  } else {
    query = query
      .eq("user_id", userId)
      .eq("product_id", productId)
      .eq("status", "pending");
  }

  const { error } = await query;
  if (error) throw error;
}

export async function POST(request: Request) {
  const webhookId = request.headers.get("webhook-id");
  const webhookSignature = request.headers.get("webhook-signature");
  const webhookTimestamp = request.headers.get("webhook-timestamp");

  if (!webhookId || !webhookSignature || !webhookTimestamp) {
    return NextResponse.json({ error: "Missing webhook signature headers." }, { status: 400 });
  }

  const rawBody = await request.text();

  try {
    if (!process.env.DODO_PAYMENTS_WEBHOOK_KEY) {
      console.error("DODO_PAYMENTS_WEBHOOK_KEY is not configured.");
      return NextResponse.json({ error: "Webhook verification is not configured." }, { status: 503 });
    }

    const dodo = getDodoClient();
    const unwrapped = dodo.webhooks.unwrap(rawBody, {
      headers: {
        "webhook-id": webhookId,
        "webhook-signature": webhookSignature,
        "webhook-timestamp": webhookTimestamp,
      },
    }) as unknown as {
      type: string;
      timestamp?: string;
      data: DodoSubscriptionPayload;
    };

    const { data: previousEvent, error: duplicateCheckError } = await supabaseAdmin
      .from("billing_webhook_events")
      .select("event_id")
      .eq("event_id", webhookId)
      .maybeSingle();
    if (duplicateCheckError) throw duplicateCheckError;
    if (previousEvent) return NextResponse.json({ received: true, duplicate: true });

    if (!isSubscriptionEvent(unwrapped.type)) {
      const { error: eventInsertError } = await supabaseAdmin
        .from("billing_webhook_events")
        .insert({ event_id: webhookId, event_type: unwrapped.type });
      if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;
      return NextResponse.json({ received: true, ignored: true });
    }

    const data = unwrapped.data;
    const subscriptionId = data.subscription_id || data.id;
    if (!subscriptionId || !data.product_id) {
      throw new Error("Subscription webhook is missing its subscription or product ID.");
    }

    const metadata = data.metadata || {};
    const metadataUserId = metadata.billchaser_user_id;
    const metadataPlan = metadata.billchaser_plan_interval;
    const metadataAttemptId = metadata.billchaser_checkout_attempt_id;
    let metadataTrialDays = Number(metadata.billchaser_trial_days ?? data.trial_period_days ?? 0);
    let checkoutAttemptTrialDays: number | null = null;

    let userId = typeof metadataUserId === "string" ? metadataUserId : null;
    let planInterval: BillingPlan | null = isPlan(metadataPlan) ? metadataPlan : null;

    if (!planInterval) {
      if (data.product_id === process.env.DODO_PRODUCT_ID_MONTHLY) planInterval = "monthly";
      if (data.product_id === process.env.DODO_PRODUCT_ID_ANNUAL) planInterval = "annual";
    }

    if (typeof metadataAttemptId === "string") {
      const { data: checkoutAttempt, error: checkoutAttemptError } = await supabaseAdmin
        .from("billing_checkout_attempts")
        .select("user_id, plan_interval, trial_days")
        .eq("id", metadataAttemptId)
        .maybeSingle();
      if (checkoutAttemptError) throw checkoutAttemptError;
      if (checkoutAttempt) {
        if (!userId) userId = checkoutAttempt.user_id;
        if (!planInterval && isPlan(checkoutAttempt.plan_interval)) {
          planInterval = checkoutAttempt.plan_interval;
        }
        if (metadataTrialDays <= 0) {
          metadataTrialDays = Number(checkoutAttempt.trial_days || 0);
        }
      }
    }

    if (!userId) {
      const { data: existingSubscription, error: existingSubscriptionError } = await supabaseAdmin
        .from("billing_subscriptions")
        .select("user_id, plan_interval")
        .eq("provider_subscription_id", subscriptionId)
        .maybeSingle();
      if (existingSubscriptionError) throw existingSubscriptionError;
      userId = existingSubscription?.user_id || null;
      if (!planInterval && isPlan(existingSubscription?.plan_interval)) planInterval = existingSubscription.plan_interval;
    }

    // Metadata may be omitted from later provider events. Recover the original
    // user, plan and trial duration from our persisted checkout attempt.
    if (
      (Boolean(userId) && (!planInterval || metadataTrialDays <= 0)) ||
      (!userId && Boolean(data.customer?.email))
    ) {
      let attemptQuery = supabaseAdmin
        .from("billing_checkout_attempts")
        .select("id, user_id, plan_interval, trial_days")
        .eq("product_id", data.product_id)
        .in("status", ["pending", "completed"])
        .order("created_at", { ascending: false })
        .limit(1);

      if (userId) {
        attemptQuery = attemptQuery.eq("user_id", userId);
      } else if (data.customer?.email) {
        attemptQuery = attemptQuery.eq("customer_email", data.customer.email.trim().toLowerCase());
      }

      const { data: attempt, error: attemptError } = await attemptQuery.maybeSingle();
      if (attemptError) throw attemptError;
      if (attempt) {
        if (!userId) userId = attempt.user_id;
        if (!planInterval && isPlan(attempt.plan_interval)) planInterval = attempt.plan_interval;
        checkoutAttemptTrialDays = Number(attempt.trial_days || 0);
      }
    }

    if (metadataTrialDays <= 0 && checkoutAttemptTrialDays !== null) {
      metadataTrialDays = checkoutAttemptTrialDays;
    }

    if (!userId || !planInterval) {
      console.error("Dodo subscription webhook could not be matched to a BillChaser user or plan.", {
        eventType: unwrapped.type,
        subscriptionId,
        productId: data.product_id,
      });
      return NextResponse.json(
        { error: "Subscription webhook could not be matched to a BillChaser checkout." },
        { status: 500 }
      );
    }

    const { data: current, error: currentError } = await supabaseAdmin
      .from("billing_subscriptions")
      .select("trial_started_at, trial_ends_at, first_paid_at, provider_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (currentError) throw currentError;

    const trialStartedAtCandidate =
      data.created_at || unwrapped.timestamp || new Date().toISOString();
    const trialEndsAtCandidate =
      data.next_billing_date ||
      new Date(
        Date.parse(trialStartedAtCandidate) +
          Math.max(0, metadataTrialDays) * 86400000
      ).toISOString();

    const isNewTrialActivation =
      unwrapped.type === "subscription.active" &&
      metadataTrialDays > 0 &&
      Number.isFinite(Date.parse(trialEndsAtCandidate)) &&
      Date.parse(trialEndsAtCandidate) > Date.now();

    let trialClaim: { trial_started_at: string; trial_ends_at: string } | null = null;
    const [
      { data: claimByUser, error: claimByUserError },
      { data: claimByEmail, error: claimByEmailError },
    ] = await Promise.all([
      supabaseAdmin
        .from("billing_trial_claims")
        .select("user_id, dodo_subscription_id, trial_started_at, trial_ends_at")
        .eq("user_id", userId)
        .maybeSingle(),
      supabaseAdmin
        .from("billing_trial_claims")
        .select("user_id, dodo_subscription_id, trial_started_at, trial_ends_at")
        .eq("customer_email", (data.customer?.email || "").trim().toLowerCase())
        .maybeSingle(),
    ]);
    if (claimByUserError) throw claimByUserError;
    if (claimByEmailError) throw claimByEmailError;
    const existingClaim = claimByUser || claimByEmail;

    if (isNewTrialActivation) {
      const alreadyUsedTrial =
        (existingClaim && existingClaim.dodo_subscription_id !== subscriptionId) ||
        (current?.trial_started_at && current.provider_subscription_id !== subscriptionId) ||
        Boolean(current?.first_paid_at && current.provider_subscription_id !== subscriptionId);

      if (alreadyUsedTrial) {
        // Do not let a second trial proceed to a future automatic charge.
        try {
          await dodo.subscriptions.update(subscriptionId, {
            status: "cancelled",
            cancel_reason: "cancelled_by_merchant",
            cancellation_comment: "A BillChaser account can only use one free trial.",
          });
        } catch (cancelError) {
          console.error("Could not cancel a duplicate-trial subscription:", cancelError);
          throw cancelError;
        }
        await markCheckoutAttemptFailed(userId, data.product_id, typeof metadataAttemptId === "string" ? metadataAttemptId : undefined);
        const { error: eventError } = await supabaseAdmin
          .from("billing_webhook_events")
          .insert({ event_id: webhookId, event_type: unwrapped.type });
        if (eventError && eventError.code !== "23505") throw eventError;
        return NextResponse.json({ received: true, duplicateTrialCancelled: true });
      }

      const startedAt = trialStartedAtCandidate;
      const trialEndsAt = trialEndsAtCandidate;

      if (existingClaim && existingClaim.dodo_subscription_id === subscriptionId) {
        // Preserve the original trial dates on repeated active/update events.
        trialClaim = {
          trial_started_at: existingClaim.trial_started_at,
          trial_ends_at: existingClaim.trial_ends_at,
        };
      } else if (!existingClaim) {
        const { error: claimInsertError } = await supabaseAdmin
          .from("billing_trial_claims")
          .insert({
            user_id: userId,
            customer_email: data.customer?.email?.trim().toLowerCase() || null,
            dodo_customer_id: data.customer?.customer_id || null,
            dodo_subscription_id: subscriptionId,
            plan_interval: planInterval,
            trial_started_at: startedAt,
            trial_ends_at: trialEndsAt,
          });

        if (claimInsertError?.code === "23505") {
          const { data: claimByUser, error: claimByUserError } = await supabaseAdmin
            .from("billing_trial_claims")
            .select("user_id, dodo_customer_id, dodo_subscription_id, trial_started_at, trial_ends_at")
            .eq("user_id", userId)
            .maybeSingle();
          if (claimByUserError) throw claimByUserError;

          const { data: claimByCustomer, error: claimByCustomerError } = data.customer?.customer_id
            ? await supabaseAdmin
                .from("billing_trial_claims")
                .select("user_id, dodo_customer_id, dodo_subscription_id, trial_started_at, trial_ends_at")
                .eq("dodo_customer_id", data.customer.customer_id)
                .maybeSingle()
            : { data: null, error: null };
          if (claimByCustomerError) throw claimByCustomerError;

          const { data: claimByEmail, error: claimByEmailError } = data.customer?.email
            ? await supabaseAdmin
                .from("billing_trial_claims")
                .select("user_id, dodo_customer_id, dodo_subscription_id, trial_started_at, trial_ends_at")
                .eq("customer_email", data.customer.email.trim().toLowerCase())
                .maybeSingle()
            : { data: null, error: null };
          if (claimByEmailError) throw claimByEmailError;

          const winningClaim = claimByUser || claimByCustomer || claimByEmail;
          if (winningClaim && winningClaim.dodo_subscription_id !== subscriptionId) {
            await dodo.subscriptions.update(subscriptionId, {
              status: "cancelled",
              cancel_reason: "cancelled_by_merchant",
              cancellation_comment: "A Dodo customer can only use one BillChaser free trial.",
            });
            await markCheckoutAttemptFailed(userId, data.product_id, typeof metadataAttemptId === "string" ? metadataAttemptId : undefined);
            const { error: eventError } = await supabaseAdmin
              .from("billing_webhook_events")
              .insert({ event_id: webhookId, event_type: unwrapped.type });
            if (eventError && eventError.code !== "23505") throw eventError;
            return NextResponse.json({ received: true, duplicateTrialCancelled: true });
          }

          if (winningClaim) {
            trialClaim = {
              trial_started_at: winningClaim.trial_started_at,
              trial_ends_at: winningClaim.trial_ends_at,
            };
          }
        } else if (claimInsertError) {
          throw claimInsertError;
        }

        trialClaim = trialClaim || { trial_started_at: startedAt, trial_ends_at: trialEndsAt };
      }
    } else if (existingClaim && existingClaim.dodo_subscription_id === subscriptionId) {
      trialClaim = {
        trial_started_at: existingClaim.trial_started_at,
        trial_ends_at: existingClaim.trial_ends_at,
      };
    }

    const currentTrialStillRunning =
      Boolean(trialClaim) && Date.parse(trialClaim!.trial_ends_at) > Date.now();

    let status = mapDodoStatus(unwrapped.type, data.status);
    if (
      currentTrialStillRunning &&
      ["subscription.active", "subscription.updated"].includes(unwrapped.type)
    ) {
      status = "trialing";
    }
    if (
      unwrapped.type === "subscription.updated" &&
      trialClaim &&
      !currentTrialStillRunning &&
      !current?.first_paid_at
    ) {
      // Do not grant access at trial end until the first renewal webhook confirms payment.
      status = "expired";
    }
    if (unwrapped.type === "subscription.renewed") status = "active";

    const now = new Date().toISOString();
    const firstChargeConfirmed =
      status === "active" &&
      (unwrapped.type === "subscription.renewed" ||
        (unwrapped.type === "subscription.active" && !currentTrialStillRunning));
    const firstPaidAt = firstChargeConfirmed
      ? current?.first_paid_at || now
      : current?.first_paid_at || null;

    const { error: upsertError } = await supabaseAdmin
      .from("billing_subscriptions")
      .upsert(
        {
          user_id: userId,
          plan_interval: planInterval,
          status,
          trial_started_at: trialClaim?.trial_started_at || current?.trial_started_at || null,
          trial_ends_at: trialClaim?.trial_ends_at || current?.trial_ends_at || null,
          current_period_start: data.previous_billing_date || data.created_at || unwrapped.timestamp || now,
          current_period_end: data.next_billing_date || null,
          cancel_at_period_end: Boolean(data.cancel_at_next_billing_date),
          intro_offer_applied: false,
          intro_price: null,
          renewal_price: planInterval === "monthly" ? 5 : 50,
          currency: data.currency || "USD",
          first_paid_at: firstPaidAt,
          provider: "dodo",
          provider_customer_id: data.customer?.customer_id || null,
          provider_subscription_id: subscriptionId,
          dodo_product_id: data.product_id,
          past_due_ends_at: data.past_due_ends_at || null,
          last_webhook_event_at: now,
          updated_at: now,
        },
        { onConflict: "user_id" }
      );

    if (upsertError) throw upsertError;

    let attemptUpdate = supabaseAdmin
      .from("billing_checkout_attempts")
      .update({
        status: "completed",
        dodo_subscription_id: subscriptionId,
        updated_at: now,
      })
      .eq("user_id", userId)
      .eq("status", "pending");

    if (typeof metadataAttemptId === "string") {
      attemptUpdate = supabaseAdmin
        .from("billing_checkout_attempts")
        .update({
          status: "completed",
          dodo_subscription_id: subscriptionId,
          updated_at: now,
        })
        .eq("id", metadataAttemptId);
    }
    const { error: attemptUpdateError } = await attemptUpdate;
    if (attemptUpdateError) throw attemptUpdateError;

    const { error: eventInsertError } = await supabaseAdmin
      .from("billing_webhook_events")
      .insert({ event_id: webhookId, event_type: unwrapped.type });
    if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;

    return NextResponse.json({ received: true, processed: true });
  } catch (error) {
    console.error("Dodo webhook verification or processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
