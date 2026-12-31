import { getDodoClient } from "./dodo";

export type VerifiedPaidPeriod = {
  paymentId: string;
  subscriptionId: string;
  startsAt: string;
  endsAt: string;
  paymentCreatedAt: string;
  amount: number;
  currency: string;
};

export async function getVerifiedPaidPeriods(
  subscriptionId: string
): Promise<VerifiedPaidPeriod[]> {
  if (!subscriptionId.trim()) {
    throw new Error("Subscription ID is required.");
  }

  const dodo = getDodoClient();
  const periods: VerifiedPaidPeriod[] = [];

  for await (const payment of dodo.payments.list({
    subscription_id: subscriptionId,
    status: "succeeded",
  })) {
    const matchesSubscription =
      payment.subscription_id === subscriptionId ||
      payment.subscription_ids?.includes(subscriptionId);

    if (
      !matchesSubscription ||
      payment.status !== "succeeded" ||
      !Number.isFinite(payment.total_amount) ||
      payment.total_amount <= 0 ||
      payment.refund_status === "full" ||
      payment.is_multi_subscription ||
      !["new", "renewal", "plan_change"].includes(
        payment.charge_type ?? ""
      )
    ) {
      continue;
    }

    const paymentCreatedAt = Date.parse(payment.created_at);

    if (!Number.isFinite(paymentCreatedAt)) {
      throw new Error("Invalid payment creation timestamp.");
    }

    for (const period of payment.service_periods ?? []) {
      if (period.subscription_id !== subscriptionId) {
        continue;
      }

      const startsAt = Date.parse(period.starts_at);
      const endsAt = Date.parse(period.ends_at);
      const proration = Number(period.proration_factor);

      if (
        !Number.isFinite(startsAt) ||
        !Number.isFinite(endsAt) ||
        endsAt <= startsAt ||
        !Number.isFinite(proration) ||
        proration <= 0
      ) {
        throw new Error("Invalid paid service period.");
      }

      periods.push({
        paymentId: payment.payment_id,
        subscriptionId,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        paymentCreatedAt: new Date(
          paymentCreatedAt
        ).toISOString(),
        amount: payment.total_amount,
        currency: payment.currency,
      });
    }
  }

  return periods.sort(
    (a, b) =>
      Date.parse(a.startsAt) - Date.parse(b.startsAt)
  );
}

export function getCurrentVerifiedPaidPeriod(
  periods: VerifiedPaidPeriod[],
  now = Date.now()
): VerifiedPaidPeriod | null {
  return (
    periods
      .filter(
        (period) =>
          Date.parse(period.startsAt) <= now &&
          Date.parse(period.endsAt) > now
      )
      .sort(
        (a, b) =>
          Date.parse(b.endsAt) - Date.parse(a.endsAt)
      )[0] ?? null
  );
}
export async function hasPotentialPaymentRisk(
  subscriptionId: string
): Promise<boolean> {
  if (!subscriptionId.trim()) {
    throw new Error("Subscription ID is required.");
  }

  const dodo = getDodoClient();
  let foundPayment = false;

  for await (const payment of dodo.payments.list({
    subscription_id: subscriptionId,
  })) {
    const matchesSubscription =
      payment.subscription_id === subscriptionId ||
      payment.subscription_ids?.includes(subscriptionId);

    if (!matchesSubscription) {
      throw new Error("Payment subscription mismatch.");
    }

    foundPayment = true;

    if (
      !Number.isFinite(payment.total_amount) ||
      payment.total_amount < 0
    ) {
      throw new Error("Invalid payment amount.");
    }

    if (
      payment.status !== "failed" &&
      payment.status !== "cancelled"
    ) {
      return true;
    }
  }

  // An empty payment history is not sufficient
  // evidence for safely releasing a failed checkout.
  return !foundPayment;
}