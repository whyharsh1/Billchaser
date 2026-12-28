import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { getDodoClient } from "../../../lib/dodo";
import { BILLING_CONFIG, getPlanProductId, type BillingPlan } from "../../../lib/billing";
import { hasBillingAccess } from "../../../lib/billing-access";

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
    return appEnvironment !== "staging" && environment === "live_mode";
  }

  // Local development may use either provider mode for controlled testing.
  if (process.env.NODE_ENV !== "production") {
    return environment === "test_mode" || environment === "live_mode";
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

    const hasAccess = hasBillingAccess(subscription);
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
  if (!user.email) {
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
      .select("status, trial_started_at, trial_ends_at, first_paid_at, provider_subscription_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (subscriptionError) throw subscriptionError;

    if (subscription && hasBillingAccess(subscription)) {
      return NextResponse.json(
        { error: "You already have a subscription. Open Billing to manage it." },
        { status: 409 }
      );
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
    const trialDays = trialAlreadyUsed ? 0 : BILLING_CONFIG.trialDays;

    // Reuse a still-valid checkout link rather than creating duplicate subscriptions.
    const { data: pending, error: pendingError } = await supabaseAdmin
      .from("billing_checkout_attempts")
      .select("id, checkout_url, created_at, plan_interval")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .maybeSingle();
    if (pendingError) throw pendingError;

    if (pending) {
      const ageMs = Date.now() - new Date(pending.created_at).getTime();
      if (pending.checkout_url && ageMs < 23 * 60 * 60 * 1000) {
        if (pending.plan_interval !== plan) {
          return NextResponse.json(
            {
              error: `You already have an unfinished ${pending.plan_interval} checkout. Complete or cancel that checkout before choosing another plan.`,
            },
            { status: 409 }
          );
        }

        return NextResponse.json({
          success: true,
          checkoutUrl: pending.checkout_url,
          planInterval: pending.plan_interval,
          trialDays,
          reused: true,
        });
      }

      if (!pending.checkout_url && ageMs < 5 * 60 * 1000) {
        return NextResponse.json(
          { error: "Your secure checkout is still being prepared. Please retry in a moment." },
          { status: 409 }
        );
      }

      const { error: expireError } = await supabaseAdmin
        .from("billing_checkout_attempts")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", pending.id);
      if (expireError) throw expireError;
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
      const checkout = await dodo.checkoutSessions.create({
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
      });

      if (!checkout.checkout_url || !checkout.session_id) {
        throw new Error("Dodo did not return a checkout URL.");
      }

      const { error: updateError } = await supabaseAdmin
        .from("billing_checkout_attempts")
        .update({
          dodo_session_id: checkout.session_id,
          checkout_url: checkout.checkout_url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
      if (updateError) throw updateError;

      return NextResponse.json({
        success: true,
        checkoutUrl: checkout.checkout_url,
        planInterval: plan,
        trialDays,
        reused: false,
      });
    } catch (checkoutError) {
      await supabaseAdmin
        .from("billing_checkout_attempts")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", attempt.id);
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
