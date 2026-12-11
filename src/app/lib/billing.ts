export const BILLING_CONFIG = {
  currency: "USD",
  trialDays: 7,
  plans: {
    monthly: {
      interval: "monthly",
      price: 5,
      intervalLabel: "month",
      productIdEnv: "DODO_PRODUCT_ID_MONTHLY",
    },
    annual: {
      interval: "annual",
      price: 50,
      intervalLabel: "year",
      productIdEnv: "DODO_PRODUCT_ID_ANNUAL",
    },
  },
} as const;

export type BillingPlan = keyof typeof BILLING_CONFIG.plans;
export type BillingInterval = BillingPlan;

export type SubscriptionStatus =
  | "inactive"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "expired";

export function getPlanProductId(plan: BillingPlan): string | undefined {
  return plan === "monthly"
    ? process.env.DODO_PRODUCT_ID_MONTHLY
    : process.env.DODO_PRODUCT_ID_ANNUAL;
}
