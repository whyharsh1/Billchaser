import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { getUserBillingAccess } from "../../lib/billing-access";

export async function GET(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const accessToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!accessToken) {
      return NextResponse.json({ error: "Please log in again." }, { status: 401 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const hasAccess =
      process.env.NODE_ENV === "development"
        ? true
        : await getUserBillingAccess(user.id);

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Your free trial or subscription has ended. Choose a plan to view email activity." },
        { status: 402 }
      );
    }

    const url = new URL(request.url);
    const invoiceId = url.searchParams.get("invoiceId");

    let query = supabaseAdmin
      .from("reminder_logs")
      .select(
        "id, invoice_id, reminder_type, recipient_email, status, sent_at, resend_email_id, error_message, created_at, email_subject, email_body"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (invoiceId) {
      query = query.eq("invoice_id", invoiceId);
    }

    const { data: logs, error: logsError } = await query;
    if (logsError) throw logsError;

    const invoiceIds = [...new Set((logs || []).map((log) => log.invoice_id))];
    const invoiceMap = new Map<
      string,
      { invoice_number: string; customer_name: string }
    >();

    if (invoiceIds.length > 0) {
      const { data: invoices, error: invoicesError } = await supabaseAdmin
        .from("invoices")
        .select("id, invoice_number, customer_name")
        .eq("user_id", user.id)
        .in("id", invoiceIds);

      if (invoicesError) throw invoicesError;

      for (const invoice of invoices || []) {
        invoiceMap.set(invoice.id, {
          invoice_number: invoice.invoice_number,
          customer_name: invoice.customer_name,
        });
      }
    }

    const history = (logs || []).map((log) => ({
      ...log,
      invoice_number: invoiceMap.get(log.invoice_id)?.invoice_number || "Invoice",
      customer_name: invoiceMap.get(log.invoice_id)?.customer_name || "Customer",
    }));

    return NextResponse.json(
      { success: true, history },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error(
      "Reminder history error:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to load email reminder history." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
