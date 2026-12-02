
import { Webhooks } from "@dodopayments/nextjs";
import { NextRequest } from "next/server";

const webhookSecret = process.env.DODO_PAYMENTS_WEBHOOK_KEY;

export async function POST(request: NextRequest) {
  if (!webhookSecret) {
    console.error("Dodo webhook secret is not configured.");

    return Response.json(
      { error: "Webhook configuration is incomplete." },
      { status: 503 }
    );
  }

  const handler = Webhooks({
    webhookKey: webhookSecret,

    onPayload: async (payload) => {
      console.log("Dodo webhook received:", payload.type);
    },
  });

  return handler(request);
}
