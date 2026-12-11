
import { NextResponse } from "next/server";
import { supabaseAdmin } from "../../lib/supabaseAdmin";
import { getUserBillingAccess } from "../../lib/billing-access";

export async function GET(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Please log in again." },
        { status: 401 }
      );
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

    const hasAccess = await getUserBillingAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Your free trial or subscription has ended. Choose a plan to view email activity." },
        { status: 402 }
      );
    }

    const { data: logs, error: logsError } = await supabaseAdmin
      .from("reminder_logs")
     .select(
  "id, invoice_id, reminder_type, due_date, recipient_email, resend_email_id, status, delivery_status, error_message, sent_at, created_at"
)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(300);

    if (logsError) throw logsError;

    const invoiceIds = [
      ...new Set((logs || []).map((log) => log.invoice_id).filter(Boolean)),
    ];

    let invoices: {
      id: string;
      invoice_number: string;
      customer_name: string;
    }[] = [];

    if (invoiceIds.length > 0) {
      const { data, error } = await supabaseAdmin
        .from("invoices")
        .select("id, invoice_number, customer_name")
        .eq("user_id", user.id)
        .in("id", invoiceIds);

      if (error) throw error;
      invoices = data || [];
    }

    const invoiceMap = new Map(
      invoices.map((invoice) => [invoice.id, invoice])
    );

    const activity = (logs || []).map((log) => {
      const invoice = invoiceMap.get(log.invoice_id);

      return {
        ...log,
        invoice_number: invoice?.invoice_number || "Invoice unavailable",
        customer_name: invoice?.customer_name || "Customer unavailable",
        reminder_category: String(log.reminder_type).startsWith("manual_")
          ? "Manual"
          : "Automatic",
      };
    });

    return NextResponse.json({ success: true, activity });
  } catch (error) {
    console.error("Email activity API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load email activity.",
      },
      { status: 500 }
    );
  }
}
