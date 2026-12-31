import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { getDodoClient } from "../../../lib/dodo";
import type { BillingPlan } from "../../../lib/billing";
import {
  getVerifiedPaidPeriods,
  getCurrentVerifiedPaidPeriod,
} from "../../../lib/dodo-payment-verification";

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
    .update({
      status: "failed",
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("product_id", productId)
    .eq("status", "pending");

  if (attemptId) {
    query = query.eq("id", attemptId);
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

    if (
      !isSubscriptionEvent(unwrapped.type) &&
      ![
       "payment.succeeded",
       "payment.failed",
       "payment.processing",
       "payment.cancelled",
      ].includes(unwrapped.type)
    ) {
      const { error: eventInsertError } = await supabaseAdmin
        .from("billing_webhook_events")
        .insert({ event_id: webhookId, event_type: unwrapped.type });
      if (eventInsertError && eventInsertError.code !== "23505") throw eventInsertError;
      return NextResponse.json({ received: true, ignored: true });
    }

  const paymentEventTypes = [
  "payment.succeeded",
  "payment.failed",
  "payment.processing",
  "payment.cancelled",
];

  const isPaymentEvent = paymentEventTypes.includes(
  unwrapped.type
);

  let data = unwrapped.data;

  if (isPaymentEvent) {
   const payment = unwrapped.data as unknown as {
    subscription_id?: string | null;
  };

  if (!payment.subscription_id) {
    return NextResponse.json({
      received: true,
      ignored: true,
    });
  }

  data = await dodo.subscriptions.retrieve(
    payment.subscription_id
  ) as unknown as DodoSubscriptionPayload;
}

  const providerEventTimestamp = unwrapped.timestamp;

  if (
    typeof providerEventTimestamp !== "string" ||
    !Number.isFinite(Date.parse(providerEventTimestamp))
  ) {
  throw new Error(
    "Subscription webhook has an invalid provider event timestamp."
  );
}

   const providerEventAt = new Date(
    providerEventTimestamp
   ).toISOString();

   const subscriptionId = data.subscription_id || data.id;
   if (!subscriptionId) {
  throw new Error("Missing Dodo subscription ID.");
}

if (!isPaymentEvent) {
  data = await dodo.subscriptions.retrieve(
    subscriptionId
  ) as unknown as DodoSubscriptionPayload;
}
    if (!subscriptionId || !data.product_id) {
      throw new Error("Subscription webhook is missing its subscription or product ID.");
    }

    const metadata = data.metadata || {};
    const metadataUserId = metadata.billchaser_user_id;
    const metadataPlan = metadata.billchaser_plan_interval;
    const metadataAttemptId = metadata.billchaser_checkout_attempt_id;
    const explicitTrialDays =
      metadata.billchaser_trial_days ??
      data.trial_period_days;

    let metadataTrialDays = Number(explicitTrialDays ?? 0);

    if (![0, 7].includes(metadataTrialDays)) {
      throw new Error("Invalid BillChaser trial duration.");
    }


    let userId = typeof metadataUserId === "string" ? metadataUserId : null;
    let planInterval: BillingPlan | null = isPlan(metadataPlan) ? metadataPlan : null;

    const productPlan: BillingPlan | null =
  data.product_id === process.env.DODO_PRODUCT_ID_MONTHLY
    ? "monthly"
    : data.product_id === process.env.DODO_PRODUCT_ID_ANNUAL
      ? "annual"
      : null;

if (!productPlan) {
  throw new Error("Unrecognized BillChaser product.");
}

if (planInterval && planInterval !== productPlan) {
  throw new Error("Subscription product and plan mismatch.");
}

planInterval = productPlan;

    if (typeof metadataAttemptId === "string") {
      const { data: checkoutAttempt, error: checkoutAttemptError } = await supabaseAdmin
        .from("billing_checkout_attempts")
        .select(
  "id, user_id, plan_interval, trial_days, product_id, customer_email, dodo_subscription_id, status"
)
        .eq("id", metadataAttemptId)
        .maybeSingle();
      if (checkoutAttemptError) throw checkoutAttemptError;
      if (checkoutAttempt) {
                if (
          (userId && checkoutAttempt.user_id !== userId) ||
          checkoutAttempt.product_id !== data.product_id ||
          checkoutAttempt.plan_interval !== productPlan ||
          (
            checkoutAttempt.dodo_subscription_id &&
            checkoutAttempt.dodo_subscription_id !== subscriptionId
          ) ||
          !data.customer?.email ||
          checkoutAttempt.customer_email.trim().toLowerCase() !==
            data.customer.email.trim().toLowerCase()
        ) {
          throw new Error("Checkout identity verification failed.");
        }

        if (
          explicitTrialDays != null &&
          checkoutAttempt.trial_days !== metadataTrialDays
        ) {
          throw new Error("Checkout trial duration mismatch.");
        }
        if (!userId) userId = checkoutAttempt.user_id;
        if (!planInterval && isPlan(checkoutAttempt.plan_interval)) {
          planInterval = checkoutAttempt.plan_interval;
        }
        if (explicitTrialDays == null) {
          metadataTrialDays = Number(checkoutAttempt.trial_days ?? 0);
        }
      }
    }

        const {
      data: existingSubscription,
      error: existingSubscriptionError,
    } = await supabaseAdmin
      .from("billing_subscriptions")
      .select("user_id, plan_interval, provider_customer_id")
      .eq("provider_subscription_id", subscriptionId)
      .maybeSingle();

    if (existingSubscriptionError) {
      throw existingSubscriptionError;
    }

    if (existingSubscription) {
      if (userId && existingSubscription.user_id !== userId) {
        throw new Error("Subscription ownership mismatch.");
      }

      if (
        existingSubscription.provider_customer_id &&
        existingSubscription.provider_customer_id !==
          data.customer?.customer_id
      ) {
        throw new Error("Subscription customer mismatch.");
      }

      userId = existingSubscription.user_id;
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

    const { data: beforeSnapshot, error: snapshotError } =
  await supabaseAdmin.rpc(
    "billchaser_subscription_snapshot",
    { p_user_id: userId }
  );

if (snapshotError) throw snapshotError;

data = await dodo.subscriptions.retrieve(
  subscriptionId
) as unknown as DodoSubscriptionPayload;

if (
  data.product_id !==
  (planInterval === "monthly"
    ? process.env.DODO_PRODUCT_ID_MONTHLY
    : process.env.DODO_PRODUCT_ID_ANNUAL)
) {
  throw new Error("Subscription product changed during reconciliation.");
}

const verifiedPeriods =
  await getVerifiedPaidPeriods(subscriptionId);

const verifiedPeriod =
  getCurrentVerifiedPaidPeriod(verifiedPeriods);

const { data: result, error: processingError } =
  await supabaseAdmin.rpc(
    "billchaser_process_dodo_webhook",
    {
      p_event_id: webhookId,
      p_expected_snapshot: beforeSnapshot ?? null,
      p_event_type: unwrapped.type,
      p_provider_event_at: providerEventAt,
      p_user_id: userId,
      p_subscription_id: subscriptionId,
      p_subscription_created_at: data.created_at || null,
      p_product_id: data.product_id,
      p_plan_interval: planInterval,
      p_customer_id: data.customer?.customer_id || null,
      p_customer_email:
        data.customer?.email?.trim().toLowerCase() || null,
      p_attempt_id:
        typeof metadataAttemptId === "string"
          ? metadataAttemptId
          : null,
      p_trial_days: metadataTrialDays,
      p_provider_status: data.status || null,
      p_period_start: data.previous_billing_date || null,
      p_period_end: data.next_billing_date || null,
      p_cancel_at_period_end:
        Boolean(data.cancel_at_next_billing_date),
      p_past_due_ends_at: data.past_due_ends_at || null,
      p_verified_payment_id:
        verifiedPeriod?.paymentId ?? null,
      p_verified_paid_start:
        verifiedPeriod?.startsAt ?? null,
      p_verified_paid_end:
        verifiedPeriod?.endsAt ?? null,
      p_verified_payment_created_at:
        verifiedPeriod?.paymentCreatedAt ?? null,
    }
  );

if (processingError) {
  throw processingError;
}

if (result?.reconciliation_required === true) {
  console.error(
    "BILLCHASER_BILLING_RECONCILIATION_REQUIRED",
    {
      subscriptionId,
      userId,
      eventId: webhookId,
      reason: result.reason,
    }
  );
}

return NextResponse.json(result);
  } catch (error) {
    console.error("Dodo webhook verification or processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
