import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { getUserBillingAccess } from "../../lib/billing-access";
import { encryptWebhookSecret } from "../../lib/payment-provider";

async function getUser(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return null;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  return error || !user ? null : user;
}

export async function GET(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    if (!(await getUserBillingAccess(user.id))) {
      return NextResponse.json({ error: "Your plan does not currently allow payment integrations." }, { status: 402 });
    }
    const { data, error } = await supabaseAdmin
      .from("payment_integrations")
      .select("id, provider, display_name, is_active, created_at, encrypted_webhook_secret")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({
      integrations: (data || []).map(({ encrypted_webhook_secret, ...item }) => ({
        ...item,
        has_webhook_secret: Boolean(encrypted_webhook_secret),
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Payment integrations GET error:", error);
    return NextResponse.json({ error: "Unable to load payment integrations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    if (!(await getUserBillingAccess(user.id))) {
      return NextResponse.json({ error: "Your plan does not currently allow payment integrations." }, { status: 402 });
    }

    const body = await request.json() as {
      provider?: unknown;
      displayName?: unknown;
      webhookSecret?: unknown;
    };
    const provider = body.provider;
    const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
    const webhookSecret = typeof body.webhookSecret === "string" ? body.webhookSecret.trim() : "";

    if (provider !== "stripe" && provider !== "razorpay") {
      return NextResponse.json({ error: "Choose Stripe or Razorpay." }, { status: 400 });
    }
    if (webhookSecret.length > 500) {
      return NextResponse.json({ error: "Webhook signing secret is too long." }, { status: 400 });
    }

    const { data: existingIntegration, error: existingError } = await supabaseAdmin
      .from("payment_integrations")
      .select("id, is_active, encrypted_webhook_secret")
      .eq("user_id", user.id)
      .eq("provider", provider)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existingIntegration?.is_active && !webhookSecret) {
      return NextResponse.json(
        { error: "This provider is already connected. Disconnect it before creating a new webhook, or enter a new signing secret to rotate the connection." },
        { status: 409 }
      );
    }

    // First create the integration to obtain a stable webhook URL. The user
    // then registers it at the provider, retrieves the signing secret, and
    // submits the secret in a second step to activate signature verification.
    const encryptedWebhookSecret = webhookSecret ? await encryptWebhookSecret(webhookSecret) : null;
    const { data, error } = await supabaseAdmin
      .from("payment_integrations")
      .upsert({
        user_id: user.id,
        provider,
        display_name: displayName || (provider === "stripe" ? "Stripe account" : "Razorpay account"),
        encrypted_webhook_secret: encryptedWebhookSecret,
        is_active: Boolean(encryptedWebhookSecret),
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,provider" })
      .select("id, provider, display_name, is_active, created_at")
      .single();

    if (error) throw error;
    const webhookUrl = `${(process.env.NEXT_PUBLIC_APP_URL || "https://www.billchaser.net").replace(/\/$/, "")}/api/webhooks/payments/${data.id}`;
    return NextResponse.json({
      success: true,
      integration: data,
      webhookUrl,
      needsSecret: !encryptedWebhookSecret,
    });
  } catch (error) {
    console.error("Payment integration save error:", error);
    return NextResponse.json({ error: "Unable to save payment integration. Check the server encryption key and try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Integration ID is required." }, { status: 400 });

    const { error } = await supabaseAdmin
      .from("payment_integrations")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Payment integration disable error:", error);
    return NextResponse.json({ error: "Unable to disconnect this integration." }, { status: 500 });
  }
}
