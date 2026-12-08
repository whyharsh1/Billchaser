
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

// POST: Paid subscription activation is retired. Existing billing records are preserved.
export async function POST() {
  return NextResponse.json(
    {
      error: "BillChaser is free to use. Paid subscriptions have been discontinued.",
    },
    { status: 410 }
  );
}
