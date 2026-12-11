import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabaseAdmin";
import { getDodoClient } from "../../../lib/dodo";

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!accessToken) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json({ error: "Your session is invalid. Please log in again." }, { status: 401 });
    }

    const { data: subscription, error } = await supabaseAdmin
      .from("billing_subscriptions")
      .select("provider_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;
    if (!subscription?.provider_customer_id) {
      return NextResponse.json(
        { error: "No Dodo Payments customer profile is linked to this account yet." },
        { status: 404 }
      );
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://www.billchaser.net").replace(/\/$/, "");
    const dodo = getDodoClient();
    const portal = await dodo.customers.customerPortal.create(
      subscription.provider_customer_id,
      { return_url: `${appUrl}/billing`, send_email: false }
    );

    return NextResponse.json({ success: true, portalUrl: portal.link });
  } catch (error) {
    console.error("Customer portal error:", error);
    return NextResponse.json(
      { error: "Unable to open subscription management right now." },
      { status: 503 }
    );
  }
}
