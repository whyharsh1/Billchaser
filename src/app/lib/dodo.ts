
import DodoPayments from "dodopayments";

const apiKey = process.env.DODO_PAYMENTS_API_KEY;

if (!apiKey) {
  throw new Error("DODO_PAYMENTS_API_KEY is missing from .env.local");
}

// Keep Test Mode enforced during development.
export const dodo = new DodoPayments({
  bearerToken: apiKey,
  environment: "test_mode",
});
