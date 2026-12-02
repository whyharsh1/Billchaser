
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";

async function authenticateUser(request: Request) {
  const authorization = request.headers.get("authorization");

  const accessToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!accessToken) {
    return { user: null, error: "Please log in again." };
  }

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) {
    return {
      user: null,
      error: "Your session is invalid. Please log in again.",
    };
  }

  return { user, error: null };
}

// GET: Retrieve the current user's subscription
export async function GET(request: Request) {
  try {
    const { user, error: authError } = await authenticateUser(request);

    if (!user) {
      return NextResponse.json(
        { error: authError },
        { status: 401 }
      );
    }

    const { data: subscription, error } = await supabaseAdmin
      .from("billing_subscriptions")
      .select(
        "plan_interval, status, trial_started_at, trial_ends_at, current_period_start, current_period_end, cancel_at_period_end, intro_offer_applied, intro_price, renewal_price, currency, first_paid_at, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      hasSubscription: Boolean(subscription),
      subscription: subscription || null,
    });
  } catch (error) {
    console.error("Subscription GET error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve subscription details." },
      { status: 500 }
    );
  }
}

// POST: Start a seven-day free trial
export async function POST(request: Request) {
  try {
    const { user, error: authError } = await authenticateUser(request);

    if (!user) {
      return NextResponse.json(
        { error: authError },
        { status: 401 }
      );
    }

    let body: { planInterval?: string };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const planInterval = body.planInterval;

    if (!["monthly", "annual"].includes(planInterval || "")) {
      return NextResponse.json(
        { error: "Please select a valid monthly or annual plan." },
        { status: 400 }
      );
    }

    // Start the trial through the protected database function.
    const { data, error } = await supabaseAdmin.rpc(
      "start_billing_trial",
      {
        p_user_id: user.id,
        p_plan_interval: planInterval,
      }
    );

    if (error) {
      console.error("Trial creation error:", error);

      const message = error.message || "";

      if (
        message.includes("already been used") ||
        message.includes("already have an active subscription")
      ) {
        return NextResponse.json(
          { error: message },
          { status: 409 }
        );
      }

      if (message.includes("Invalid subscription plan")) {
        return NextResponse.json(
          { error: message },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: "Unable to start your free trial. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your 7-day free trial has started!",
      subscription: data,
    });
  } catch (error) {
    console.error("Subscription POST error:", error);

    return NextResponse.json(
      { error: "Something went wrong while starting your trial." },
      { status: 500 }
    );
  }
}
