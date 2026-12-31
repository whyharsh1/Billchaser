import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { encryptPaymentSecret } from "../../lib/payment-gateway";
import { getUserBillingAccess } from "../../lib/billing-access";

async function getUser(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) return null;

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  return error || !user ? null : user;
}

function getAppUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://www.billchaser.net").replace(/\/$/, "");
}

export async function GET(request: Request) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("payment_gateway_connections")
      .select("id, provider, account_label, api_key_id, is_enabled, created_at, updated_at")
      .eq("user_id", user.id)
      .eq("provider", "razorpay")
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      connection: data
        ? {
            id: data.id,
            provider: data.provider,
            accountLabel: data.account_label,
            keyIdMasked: data.api_key_id
              ? data.api_key_id.slice(0, 8) + "••••••••"
              : "",
            enabled: data.is_enabled,
            webhookUrl: `${getAppUrl()}/api/webhooks/razorpay/${data.id}`,
            createdAt: data.created_at,
          }
        : null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Payment gateway status error:", error);
    return NextResponse.json(
      { error: "Unable to load payment gateway connection." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  let body: {
    provider?: unknown;
    accountLabel?: unknown;
    keyId?: unknown;
    keySecret?: unknown;
    webhookSecret?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid connection details." }, { status: 400 });
  }

  if (body.provider !== "razorpay") {
    return NextResponse.json({ error: "Only Razorpay is supported in this first release." }, { status: 400 });
  }

  const accountLabel = String(body.accountLabel || "Razorpay account").trim().slice(0, 80);
  const keyId = String(body.keyId || "").trim();
  const keySecret = String(body.keySecret || "").trim();
  const webhookSecret = String(body.webhookSecret || "").trim();

  if (!keyId || !keySecret || !webhookSecret) {
    return NextResponse.json({
      error: "Enter your Razorpay Key ID, Key Secret and Webhook Secret.",
    }, { status: 400 });
  }

  if (!/^rzp_(test|live)_/.test(keyId)) {
    return NextResponse.json({
      error: "The Key ID should start with rzp_test_ or rzp_live_.",
    }, { status: 400 });
  }

  try {
    const hasAccess = await getUserBillingAccess(user.id);

    if (!hasAccess) {
      return NextResponse.json(
        {
          error: "An active subscription or free trial is required to configure payment integrations.",
        },
        { status: 403 }
      );
    }

    // Validate the freelancer's API credentials with a read-only request before saving.
    const credentialCheck = await fetch("https://api.razorpay.com/v1/payments?count=1", {
      method: "GET",
      headers: {
        Authorization: "Basic " + btoa(`${keyId}:${keySecret}`),
      },
    });

    if (!credentialCheck.ok) {
      return NextResponse.json(
        { error: "Razorpay could not verify these API credentials. Check the Key ID and Key Secret, and make sure they belong to the same Test or Live mode." },
        { status: 400 }
      );
    }

    const [encryptedApiSecret, encryptedWebhookSecret] = await Promise.all([
      encryptPaymentSecret(keySecret),
      encryptPaymentSecret(webhookSecret),
    ]);

    const { data, error } = await supabaseAdmin
      .from("payment_gateway_connections")
      .upsert({
        user_id: user.id,
        provider: "razorpay",
        account_label: accountLabel || "Razorpay account",
        api_key_id: keyId,
        api_secret_ciphertext: encryptedApiSecret,
        webhook_secret_ciphertext: encryptedWebhookSecret,
        is_enabled: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,provider" })
      .select("id, provider, account_label, api_key_id, is_enabled, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json({
      success: true,
      connection: {
        id: data.id,
        provider: data.provider,
        accountLabel: data.account_label,
        keyIdMasked: data.api_key_id.slice(0, 8) + "••••••••",
        enabled: data.is_enabled,
        webhookUrl: `${getAppUrl()}/api/webhooks/razorpay/${data.id}`,
        createdAt: data.created_at,
      },
      message: "Razorpay credentials saved encrypted. Add the webhook URL to your Razorpay account.",
    });
  } catch (error) {
    console.error("Razorpay connection save error:", error);
    return NextResponse.json(
      { error: "Unable to save the Razorpay connection. Check the server encryption key and try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  }

  try {
    const { data: connection, error: connectionError } = await supabaseAdmin
      .from("payment_gateway_connections")
      .select("id")
      .eq("user_id", user.id)
      .eq("provider", "razorpay")
      .maybeSingle();

    if (connectionError) throw connectionError;

    if (connection) {
      const { data: activeLinks, error: activeLinksError } = await supabaseAdmin
        .from("invoice_payment_links")
        .select("id")
        .eq("user_id", user.id)
        .eq("connection_id", connection.id)
        .in("status", ["created", "partially_paid"])
        .limit(1);

      if (activeLinksError) throw activeLinksError;

      if (activeLinks?.length) {
        return NextResponse.json({
          error: "This Razorpay account still has active customer payment links. Let them complete or cancel those links before disconnecting, so incoming payments can still be reconciled.",
        }, { status: 409 });
      }
    }

    const { error } = await supabaseAdmin
      .from("payment_gateway_connections")
      .delete()
      .eq("user_id", user.id)
      .eq("provider", "razorpay");

    if (error) throw error;

    return NextResponse.json({ success: true, message: "Razorpay has been disconnected." });
  } catch (error) {
    console.error("Razorpay connection delete error:", error);
    return NextResponse.json({ error: "Unable to disconnect Razorpay." }, { status: 500 });
  }
}
