
export const BILLING_CONFIG = {
  trialDays: 7,
  currency: "USD",

  plans: {
    monthly: {
      interval: "monthly",
      introductoryPrice: 9,
      renewalPrice: 15,
      intervalLabel: "month",
    },

    annual: {
      interval: "annual",
      introductoryPrice: 89,
      renewalPrice: 130,
      intervalLabel: "year",
    },
  },
} as const;

export type BillingPlan = keyof typeof BILLING_CONFIG.plans;

export type SubscriptionStatus =
  | "inactive"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "expired";
