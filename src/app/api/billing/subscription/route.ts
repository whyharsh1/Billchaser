import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { hasPotentialPaymentRisk } from "../../../lib/dodo-payment-verification";
import {
  getDodoClient,
  retrieveDodoCheckout,
  expireDodoCheckout,
  isDodoCheckoutExpiredWithoutPayment,
} from "../../../lib/dodo";
import { BILLING_CONFIG, getPlanProductId, type BillingPlan } from "../../../lib/billing";
import { hasBillingAccess, getPrelaunchAccess } from "../../../lib/billing-access";

function isDodoCheckoutEnabled(request: Request) {
  const configured = Boolean(
    process.env.DODO_PAYMENTS_API_KEY &&
      process.env.DODO_PAYMENTS_WEBHOOK_KEY &&
      process.env.DODO_PRODUCT_ID_MONTHLY &&
      process.env.DODO_PRODUCT_ID_ANNUAL
  );

  if (!configured) return false;

  const hostname = new URL(request.url).hostname.toLowerCase();
  const environment = process.env.DODO_PAYMENTS_ENVIRONMENT;
  const appEnvironment = process.env.BILLCHASER_ENV;

  // Staging is deliberately isolated: only the staging hostname, staging
  // Worker, and Dodo TEST credentials may create test checkout sessions.
  if (hostname === "staging.billchaser.net") {
    return appEnvironment === "staging" && environment === "test_mode";
  }

  // Never permit Dodo TEST credentials or a staging Worker on production hosts.
if (hostname === "billchaser.net" || hostname === "www.billchaser.net") {
  return (
    appEnvironment === "production" &&
    environment === "live_mode" &&
    process.env.BILLCHASER_LIVE_CHECKOUT_ENABLED === "true"
  );
}

  // Local development may use either provider mode for controlled testing.
  if (process.env.NODE_ENV !== "production") {
  return environment === "test_mode";
}

  return false;
}

async function authenticateUser(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

  if (!accessToken) return { user: null, error: "Please log in again." };

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) {
    return { user: null, error: "Your session is invalid. Please log in again." };
  }

  return { user, error: null };
}

export async function GET(request: Request) {
  try {
    const { user, error: authError } = await authenticateUser(request);
    if (!user) return NextResponse.json({ error: authError }, { status: 401 });

    const [
      { data: subscription, error },
      { data: claimByUser, error: claimByUserError },
      { data: claimByEmail, error: claimByEmailError },
    ] = await Promise.all([
      supabaseAdmin
        .from("billing_subscriptions")
        .select(
          "plan_interval, status, trial_started_at, trial_ends_at, current_period_start, current_period_end, cancel_at_period_end, intro_offer_applied, intro_price, renewal_price, currency, first_paid_at, created_at, updated_at, provider_customer_id, provider_subscription_id, past_due_ends_at"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabaseAdmin
        .from("billing_trial_claims")
        .select("trial_started_at, trial_ends_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabaseAdmin
        .from("billing_trial_claims")
        .select("trial_started_at, trial_ends_at")
        .eq("customer_email", (user.email || "").trim().toLowerCase())
        .maybeSingle(),
    ]);

    if (error) throw error;
    if (claimByUserError) throw claimByUserError;
    if (claimByEmailError) throw claimByEmailError;

    const hasSubscriptionAccess = hasBillingAccess(subscription);
    const prelaunchAccessUntil = hasSubscriptionAccess
      ? null
      : await getPrelaunchAccess(user.id);

    const hasPrelaunchAccess = Boolean(prelaunchAccessUntil);
    const hasAccess = hasSubscriptionAccess || hasPrelaunchAccess;
    const trialAlreadyUsed = Boolean(
      claimByUser ||
      claimByEmail ||
      subscription?.trial_started_at ||
      subscription?.first_paid_at
    );

    return NextResponse.json(
      {
        success: true,
        hasSubscription: Boolean(subscription),
        hasAccess,
        hasSubscriptionAccess,
        hasPrelaunchAccess,
        prelaunchAccessUntil,
        trialEligible: !trialAlreadyUsed,
        checkoutEnabled: isDodoCheckoutEnabled(request),
        subscription: subscription || null,
        trial: claimByUser || claimByEmail || null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Subscription GET error:", error);
    return NextResponse.json(
      { error: "Unable to retrieve subscription details." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  let body: { planInterval?: unknown };
  try {
    body = (await request.json()) as { planInterval?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  const planInterval = body.planInterval;
  if (planInterval !== "monthly" && planInterval !== "annual") {
    return NextResponse.json({ error: "Choose a valid subscription plan." }, { status: 400 });
  }

  const { user, error: authError } = await authenticateUser(request);
  if (!user) return NextResponse.json({ error: authError }, { status: 401 });
  if (!user.email || !user.email_confirmed_at) {
    return NextResponse.json({ error: "Your account must have a verified email address." }, { status: 400 });
  }

  if (!isDodoCheckoutEnabled(request)) {
    return NextResponse.json(
      { error: "Subscriptions are temporarily unavailable while BillChaser completes payment-provider verification." },
      { status: 503 }
    );
  }

  const plan = planInterval as BillingPlan;
  const productId = getPlanProductId(plan);
  if (!productId) {
    return NextResponse.json(
      { error: plan === "monthly"
        ? "Monthly subscription product is not configured yet."
        : "Annual subscription product is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const { data: subscription, error: subscriptionError } = await supabaseAdmin
      .from("billing_subscriptions")
      .select("status, trial_started_at, trial_ends_at, first_paid_at, provider_subscription_id, current_period_end, past_due_ends_at, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle();
    if (subscriptionError) throw subscriptionError;

    if (subscription && hasBillingAccess(subscription)) {
      return NextResponse.json(
        { error: "You already have a subscription. Open Billing to manage it." },
        { status: 409 }
      );
    }
    // Expired local access does not guarantee that
// the provider has stopped recurring billing.
if (subscription?.provider_subscription_id) {
  const dodo = getDodoClient();

  const providerSubscription =
    await dodo.subscriptions.retrieve(
      subscription.provider_subscription_id
    );

  const providerStatus = String(
    providerSubscription.status
  ).toLowerCase();

  const terminalStatuses = [
    "cancelled",
    "canceled",
    "expired",
    "failed",
  ];

  if (!terminalStatuses.includes(providerStatus)) {
    return NextResponse.json(
      {
        error:
          "Your previous subscription is still open with our payment provider. Please manage it through the billing portal before starting another subscription.",
      },
      { status: 409 }
    );
  }
}

    const [{ data: claimByUser, error: claimByUserError }, { data: claimByEmail, error: claimByEmailError }] =
      await Promise.all([
        supabaseAdmin
          .from("billing_trial_claims")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabaseAdmin
          .from("billing_trial_claims")
          .select("user_id")
          .eq("customer_email", user.email.trim().toLowerCase())
          .maybeSingle(),
      ]);
    if (claimByUserError) throw claimByUserError;
    if (claimByEmailError) throw claimByEmailError;

    const trialAlreadyUsed = Boolean(
      claimByUser || claimByEmail || subscription?.trial_started_at || subscription?.first_paid_at
    );
    const trialDays =
      plan === "monthly" && !trialAlreadyUsed
        ? BILLING_CONFIG.trialDays
        : 0;

    // Reuse a still-valid checkout link rather than creating duplicate subscriptions.
    const { data: pending, error: pendingError } = await supabaseAdmin
      .from("billing_checkout_attempts")
      .select(
  "id, checkout_url, created_at, plan_interval, trial_days, dodo_session_id, dodo_subscription_id, checkout_request, checkout_request_started_at, provider_expires_at"
)
      .eq("user_id", user.id)
      .eq("status", "pending")
      .maybeSingle();
    if (pendingError) throw pendingError;

       if (pending) {
             if (
        pending.dodo_subscription_id &&
        pending.dodo_session_id
      ) {
        const dodo = getDodoClient();

        const previousSubscription =
          await dodo.subscriptions.retrieve(
            pending.dodo_subscription_id
          );

        if (
          previousSubscription.subscription_id !==
          pending.dodo_subscription_id
        ) {
          throw new Error(
            "Previous subscription identity mismatch."
          );
        }

        if (previousSubscription.status === "failed") {
          let session = await retrieveDodoCheckout(
            pending.dodo_session_id
          );

          const expiresAt = Date.parse(
            session.expires_at || ""
          );

          if (!Number.isFinite(expiresAt)) {
            throw new Error(
              "Checkout expiration is unknown."
            );
          }

          if (expiresAt > Date.now()) {
            await expireDodoCheckout(
              pending.dodo_session_id
            );
          }

          session = await retrieveDodoCheckout(
            pending.dodo_session_id
          );

          const confirmedExpiry = Date.parse(
            session.expires_at || ""
          );

          const paymentRisk =
            await hasPotentialPaymentRisk(
              pending.dodo_subscription_id
            );

          const confirmedSubscription =
            await dodo.subscriptions.retrieve(
              pending.dodo_subscription_id
            );

          if (
            Number.isFinite(confirmedExpiry) &&
            confirmedExpiry <= Date.now() &&
            session.payment_status === "failed" &&
            Boolean(session.payment_id) &&
            !paymentRisk &&
            confirmedSubscription.status === "failed"
          ) {
            const {
              data: released,
              error: releaseError,
            } = await supabaseAdmin
              .from("billing_checkout_attempts")
              .update({
                status: "failed",
                provider_expires_at: session.expires_at,
                updated_at: new Date().toISOString(),
              })
              .eq("id", pending.id)
              .eq("user_id", user.id)
              .eq("status", "pending")
              .eq(
                "dodo_subscription_id",
                pending.dodo_subscription_id
              )
              .eq(
                "dodo_session_id",
                pending.dodo_session_id
              )
              .select("id")
              .maybeSingle();

            if (releaseError) throw releaseError;

            return NextResponse.json(
              {
                error: released
                  ? "Your failed checkout has been cleared. Please select your plan again."
                  : "Your checkout status changed. Please refresh Billing.",
              },
              { status: 409 }
            );
          }
        }

        return NextResponse.json(
          {
            error:
              "Your previous subscription requires verification. Please contact support if this persists.",
          },
          { status: 409 }
        );
      }

            if (
        !pending.dodo_session_id &&
        !pending.checkout_url &&
        !pending.dodo_subscription_id &&
        pending.checkout_request &&
        pending.checkout_request_started_at
      ) {
        const startedAt = Date.parse(
          pending.checkout_request_started_at
        );



        const expectedPendingTrialDays =
          pending.plan_interval === "monthly" && !trialAlreadyUsed
            ? BILLING_CONFIG.trialDays
            : 0;

        if (pending.trial_days !== expectedPendingTrialDays) {
          return NextResponse.json(
            {
              error:
                "Your previous checkout uses outdated trial terms and requires verification. Please contact support before starting another checkout.",
            },
            { status: 409 }
          );
        }

        const elapsedMs = Date.now() - startedAt;

        const recoveryWindowMs =
          23 * 60 * 60 * 1000;

        if (
          !Number.isFinite(startedAt) ||
          elapsedMs < 0 ||
          elapsedMs >= recoveryWindowMs
        ) {
          return NextResponse.json(
            {
              error:
                "Your previous checkout requires manual verification. Please contact support.",
            },
            { status: 409 }
          );
        }

        const dodo = getDodoClient();

        const recovered =
          await dodo.checkoutSessions.create(
            pending.checkout_request,
            {
              idempotencyKey: pending.id,
            }
          );

        if (
          !recovered.session_id ||
          !recovered.checkout_url
        ) {
          throw new Error(
            "Dodo checkout recovery returned incomplete details."
          );
        }

        const {
          data: recoveredAttempt,
          error: recoveryError,
        } = await supabaseAdmin
          .from("billing_checkout_attempts")
          .update({
            dodo_session_id: recovered.session_id,
            checkout_url: recovered.checkout_url,
            updated_at: new Date().toISOString(),
          })
          .eq("id", pending.id)
          .eq("user_id", user.id)
          .eq("status", "pending")
          .is("dodo_session_id", null)
          .is("dodo_subscription_id", null)
          .select("id")
          .maybeSingle();

        if (recoveryError) throw recoveryError;

        return NextResponse.json(
          {
            error: recoveredAttempt
              ? "Your previous checkout has been recovered. Please select your plan again to continue."
              : "Your checkout status has changed. Please refresh Billing.",
          },
          { status: 409 }
        );
      }


              if (
        !pending.dodo_session_id ||
        !pending.checkout_url ||
        pending.dodo_subscription_id
      ) {
        return NextResponse.json(
          {
            error:
              "Your previous checkout requires verification. Please contact support if this persists.",
          },
          { status: 409 }
        );
      }
      let session = await retrieveDodoCheckout(
        pending.dodo_session_id
      );

      const noPayment =
        session.payment_id === null &&
        session.payment_status === null;

      const expiresAt = Date.parse(
        session.expires_at || ""
      );

      const isOpen =
        Number.isFinite(expiresAt) &&
        expiresAt > Date.now();

      if (
        noPayment &&
        isOpen &&
        pending.plan_interval === plan &&
        pending.trial_days === trialDays
      ) {
        return NextResponse.json({
          success: true,
          checkoutUrl: pending.checkout_url,
          planInterval: pending.plan_interval,
          trialDays: pending.trial_days,
          reused: true,
        });
      }

      if (
        noPayment &&
        isOpen &&
        (pending.plan_interval !== plan ||
          pending.trial_days !== trialDays)
      ) {
        await expireDodoCheckout(
          pending.dodo_session_id
        );

        session = await retrieveDodoCheckout(
          pending.dodo_session_id
        );
      }

      if (
        !isDodoCheckoutExpiredWithoutPayment(session)
      ) {
        return NextResponse.json(
          {
            error:
              "Your previous checkout requires payment verification. Please refresh Billing or contact support.",
          },
          { status: 409 }
        );
      }

      const { data: retired, error: retireError } =
        await supabaseAdmin
          .from("billing_checkout_attempts")
          .update({
            status: "expired",
            provider_expires_at: session.expires_at,
            updated_at: new Date().toISOString(),
          })
          .eq("id", pending.id)
          .eq("user_id", user.id)
          .eq("status", "pending")
          .eq("dodo_session_id", pending.dodo_session_id)
          .is("dodo_subscription_id", null)
          .select("id")
          .maybeSingle();

      if (retireError) throw retireError;

      if (!retired) {
        return NextResponse.json(
          {
            error:
              "Your checkout status changed. Please refresh Billing and try again.",
          },
          { status: 409 }
        );
      }

      // Restart eligibility checks on the next request.
      return NextResponse.json(
        {
          error:
            "Your previous checkout has expired safely. Please select your plan again to continue.",
        },
        { status: 409 }
      );
    }
    const { data: attempt, error: insertError } = await supabaseAdmin
      .from("billing_checkout_attempts")
      .insert({
        user_id: user.id,
        plan_interval: plan,
        product_id: productId,
        customer_email: user.email.trim().toLowerCase(),
        trial_days: trialDays,
        status: "pending",
      })
      .select("id")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "A checkout is already being prepared. Refresh Billing and try again." },
          { status: 409 }
        );
      }
      throw insertError;
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://www.billchaser.net").replace(/\/$/, "");
    const name =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : user.email.split("@")[0];

    try {
      const dodo = getDodoClient();
      const checkoutRequest = {
        product_cart: [{ product_id: productId, quantity: 1 }],
        customer: { email: user.email, name },
        feature_flags: { allow_customer_editing_email: false },
        subscription_data: { trial_period_days: trialDays },
        metadata: {
          billchaser_user_id: user.id,
          billchaser_plan_interval: plan,
          billchaser_trial_days: String(trialDays),
          billchaser_checkout_attempt_id: attempt.id,
        },
                return_url: `${appUrl}/billing?checkout=returned`,
        cancel_url: `${appUrl}/billing?checkout=cancelled`,
            };

      const { data: savedRequest, error: saveRequestError } =
        await supabaseAdmin
          .from("billing_checkout_attempts")
          .update({
            checkout_request: checkoutRequest,
            checkout_request_started_at:
              new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", attempt.id)
          .eq("user_id", user.id)
          .eq("status", "pending")
          .is("checkout_request", null)
          .select("id")
          .single();

      if (saveRequestError) throw saveRequestError;

      if (!savedRequest) {
        throw new Error(
          "Unable to persist checkout request safely."
        );
      }

      const checkout = await dodo.checkoutSessions.create(
        checkoutRequest,
        {
          idempotencyKey: attempt.id,
        }
      );

      if (!checkout.checkout_url || !checkout.session_id) {
        throw new Error("Dodo did not return a checkout URL.");
      }

      const { data: savedCheckout, error: updateError } =
  await supabaseAdmin
    .from("billing_checkout_attempts")
    .update({
      dodo_session_id: checkout.session_id,
      checkout_url: checkout.checkout_url,
      updated_at: new Date().toISOString(),
    })
    .eq("id", attempt.id)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .is("dodo_subscription_id", null)
    .is("dodo_session_id", null)
    .select("id")
    .maybeSingle();

if (updateError) throw updateError;

if (!savedCheckout) {
  return NextResponse.json(
    {
      error:
        "Your checkout status has changed. Please refresh Billing and try again.",
    },
    { status: 409 }
  );
}

      return NextResponse.json({
        success: true,
        checkoutUrl: checkout.checkout_url,
        planInterval: plan,
        trialDays,
        reused: false,
      });
    } catch (checkoutError) {
  // Dodo may have created the session even if the
  // response or subsequent database update failed.
  // Keep the attempt pending until reconciled.
  console.error(
    "Checkout creation requires reconciliation:",
    attempt.id
  );

  throw checkoutError;
}
  } catch (error) {
    console.error("Subscription checkout error:", error);
    return NextResponse.json(
      { error: "Unable to start checkout right now. Please try again." },
      { status: 503 }
    );
  }
}
