import type { SubscriptionStatus } from "./billing";
import { supabaseAdmin } from "./supabaseAdmin";

export type BillingSubscription = {
  status: SubscriptionStatus | string;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  past_due_ends_at?: string | null;
  cancel_at_period_end?: boolean | null;
};

function isFuture(value?: string | null, now = Date.now()) {
  if (!value) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > now;
}

export function hasBillingAccess(
  subscription: BillingSubscription | null | undefined,
  now = Date.now()
): boolean {
  if (!subscription) return false;

  if (subscription.status === "active") {
    return isFuture(subscription.current_period_end, now);
  }

  if (subscription.status === "trialing") {
    return isFuture(subscription.trial_ends_at, now);
  }

  if (subscription.status === "past_due") {
    return isFuture(subscription.past_due_ends_at, now);
  }

  if (subscription.status === "canceled" && subscription.cancel_at_period_end) {
    return isFuture(subscription.current_period_end, now);
  }

  return false;
}

export async function getUserBillingAccess(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("billing_subscriptions")
    .select("status, trial_ends_at, current_period_end, past_due_ends_at, cancel_at_period_end")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (hasBillingAccess(data)) return true;

  return Boolean(await getPrelaunchAccess(userId));
}


type PrelaunchEntitlement = {
  user_id: string;
  expires_at: string;
};

export async function getPrelaunchAccess(
  userId: string
): Promise<string | null> {
  const { data, error } = await supabaseAdmin.rpc(
    "billchaser_prelaunch_entitlements",
    { p_user_id: userId }
  );

  if (error) throw error;

  const rows = (data ?? []) as PrelaunchEntitlement[];
  return rows[0]?.expires_at ?? null;
}

export async function getPrelaunchUserIds(): Promise<string[]> {
  const { data, error } = await supabaseAdmin.rpc(
    "billchaser_prelaunch_entitlements",
    { p_user_id: null }
  );

  if (error) throw error;

  return ((data ?? []) as PrelaunchEntitlement[])
    .map((row) => row.user_id);
}
