
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "../../lib/supabaseAdmin";

type ResendEvent = {
  type: string;
  created_at?: string;
  data: {
    email_id?: string;
    to?: string | string[];
    [key: string]: unknown;
  };
};

const statusMap: Record<string, string> = {
  "email.sent": "sent",
  "email.delivered": "delivered",
  "email.delivery_delayed": "delayed",
  "email.bounced": "bounced",
  "email.complained": "complained",
  "email.opened": "opened",
  "email.clicked": "clicked",
  "email.failed": "failed",
  "email.suppressed": "suppressed",
};

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
    const resendApiKey = process.env.RESEND_API_KEY;

    if (!webhookSecret || !resendApiKey) {
      console.error("Resend webhook environment variables are missing.");

      return NextResponse.json(
        { error: "Webhook is not configured." },
        { status: 500 }
      );
    }

    // Read the original request body for signature verification.
    const payload = await request.text();

    const resend = new Resend(resendApiKey);

    const verifiedEvent = resend.webhooks.verify({
      payload,
      headers: {
        id: request.headers.get("svix-id") ?? "",
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret,
    });

    // Convert the SDK event type into our application event type.
    const event = verifiedEvent as unknown as ResendEvent;

    const svixId = request.headers.get("svix-id");

    if (!svixId) {
      return NextResponse.json(
        { error: "Missing webhook event ID." },
        { status: 400 }
      );
    }

    const emailId = event.data?.email_id ?? null;
    const deliveryStatus = statusMap[event.type];

    // Acknowledge events that BillChaser does not track.
    if (!deliveryStatus) {
      return NextResponse.json({
        received: true,
        ignored: true,
      });
    }

    // Update the matching email activity record.
    // This happens before event insertion so Resend retries can
    // safely retry the update if the database temporarily fails.
    if (emailId) {
      const { error: updateError } = await supabaseAdmin
        .from("reminder_logs")
        .update({
          delivery_status: deliveryStatus,
        })
        .eq("resend_email_id", emailId);

      if (updateError) {
        console.error(
          "Could not update reminder delivery status:",
          updateError
        );

        return NextResponse.json(
          { error: "Could not update email activity." },
          { status: 500 }
        );
      }
    }

    // Store the webhook event.
    const { error: insertError } = await supabaseAdmin
      .from("resend_webhook_events")
      .insert({
        svix_id: svixId,
        resend_email_id: emailId,
        event_type: event.type,
        recipient_email: Array.isArray(event.data?.to)
          ? event.data.to.join(", ")
          : event.data?.to ?? null,
        event_created_at: event.created_at ?? null,
        payload: event,
      });

    if (insertError) {
      // A duplicate event is safe to acknowledge.
      if (insertError.code === "23505") {
        return NextResponse.json({
          received: true,
          duplicate: true,
        });
      }

      console.error(
        "Could not save Resend webhook event:",
        insertError
      );

      return NextResponse.json(
        { error: "Could not save webhook event." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      event: event.type,
      delivery_status: deliveryStatus,
    });
  } catch (error) {
    console.error("Resend webhook error:", error);

    return NextResponse.json(
      { error: "Webhook verification or processing failed." },
      { status: 400 }
    );
  }
}
