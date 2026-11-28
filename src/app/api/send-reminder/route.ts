
import { NextResponse } from "next/server";
import { Resend } from "resend";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is missing from .env.local." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      customerEmail,
      customerName,
      invoiceNumber,
      amount,
      currency,
      dueDate,
    } = body;

    if (
      !customerEmail ||
      !customerName ||
      !invoiceNumber ||
      amount === undefined ||
      !currency ||
      !dueDate
    ) {
      return NextResponse.json(
        { error: "Some invoice information is missing." },
        { status: 400 }
      );
    }

    const email = String(customerEmail).trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid customer email address." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);

    const safeName = escapeHtml(String(customerName));
    const safeInvoice = escapeHtml(String(invoiceNumber));
    const safeCurrency = escapeHtml(String(currency));
    const safeDueDate = escapeHtml(String(dueDate));

    const { data, error } = await resend.emails.send({
      from: "BillChaser <onboarding@resend.dev>",
      to: [email],
      subject: `Payment Reminder: Invoice ${String(invoiceNumber)}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>Payment Reminder</h2>

          <p>Dear ${safeName},</p>

          <p>
            This is a friendly reminder that your invoice is still outstanding.
          </p>

          <p><strong>Invoice:</strong> ${safeInvoice}</p>
          <p><strong>Amount:</strong> ${safeCurrency} ${Number(amount).toFixed(2)}</p>
          <p><strong>Due date:</strong> ${safeDueDate}</p>

          <p>Please arrange payment at your earliest convenience.</p>

          <p>Thank you,<br />BillChaser</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend rejected the email:", error);

      return NextResponse.json(
        {
          error: error.message || "Resend could not send the email.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Reminder email accepted by Resend.",
      id: data?.id,
    });
  } catch (error) {
    console.error("Reminder API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
