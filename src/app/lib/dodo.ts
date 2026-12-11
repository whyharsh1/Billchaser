import DodoPayments from "dodopayments";

export function getDodoClient() {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY;
  if (!apiKey) {
    throw new Error("DODO_PAYMENTS_API_KEY is not configured.");
  }

  const environment = process.env.DODO_PAYMENTS_ENVIRONMENT || "test_mode";
  if (environment !== "test_mode" && environment !== "live_mode") {
    throw new Error("DODO_PAYMENTS_ENVIRONMENT must be test_mode or live_mode.");
  }

  return new DodoPayments({
    bearerToken: apiKey,
    environment,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY || null,
  });
}
