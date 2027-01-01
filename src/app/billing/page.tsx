"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandMark from "../components/BrandMark";
import { createClient } from "../lib/supabase";
import type { BillingPlan } from "../lib/billing";

type SubscriptionData = {
  plan_interval?: string | null;
  status?: string | null;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
  provider_customer_id?: string | null;
  provider_subscription_id?: string | null;
};

type BillingResponse = {
  hasSubscription: boolean;
  hasAccess: boolean;
  hasSubscriptionAccess: boolean;
  hasPrelaunchAccess: boolean;
  prelaunchAccessUntil: string | null;
  trialEligible: boolean;
  checkoutEnabled: boolean;
  subscription: SubscriptionData | null;
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function BillingPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<BillingPlan>("monthly");
  const [billing, setBilling] = useState<BillingResponse | null>(null);
  const [accessToken, setAccessToken] = useState("");

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.user || !session.access_token) {
      const nextPath = window.location.pathname + window.location.search;
      router.replace("/signup?next=" + encodeURIComponent(nextPath));
      return;
    }

    setAccessToken(session.access_token);
    try {
      const response = await fetch("/api/billing/subscription", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load billing details.");
      setBilling(result as BillingResponse);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load billing details.");
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("plan");
    if (plan === "monthly" || plan === "annual") setSelectedPlan(plan);
    if (params.get("checkout") === "returned") {
      setNotice("You returned from checkout. Your subscription status will update as soon as Dodo confirms it.");
    } else if (params.get("checkout") === "cancelled") {
      setNotice("Checkout was cancelled. No subscription was started.");
    }
    void loadBilling();
  }, [loadBilling]);

  async function startCheckout() {
    if (!accessToken) return;
    setWorking(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/billing/subscription", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ planInterval: selectedPlan }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to start checkout.");
      if (!result.checkoutUrl) throw new Error("The payment provider did not return a checkout link.");
      window.location.assign(result.checkoutUrl);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Unable to start checkout.");
      setWorking(false);
    }
  }

  async function openCustomerPortal() {
    if (!accessToken) return;
    setWorking(true);
    setError("");

    try {
      const response = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to open subscription management.");
      if (!result.portalUrl) throw new Error("The payment provider did not return a portal link.");
      window.location.assign(result.portalUrl);
    } catch (portalError) {
      setError(portalError instanceof Error ? portalError.message : "Unable to open subscription management.");
      setWorking(false);
    }
  }

  const subscription = billing?.subscription;
  const currentIsTrial = subscription?.status === "trialing";

  const selectedPlanHasTrial =
    selectedPlan === "monthly" &&
    billing?.trialEligible === true;

  if (loading) {
    return (
      <main className="bc-workspace flex min-h-screen items-center justify-center bg-[#16072f] text-violet-200">
        Loading billing details...
      </main>
    );
  }

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-8 text-white sm:px-7 lg:px-10">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1100px]">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <Link href="/dashboard" className="inline-flex items-center gap-3">
            <BrandMark size="md" />
            <span className="text-3xl font-extrabold tracking-tight">BillChaser<span className="text-violet-300">.</span></span>
          </Link>
          <nav className="flex flex-wrap gap-2">
            <Link href="/dashboard" className="rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80">Dashboard</Link>
            <Link href="/account" className="rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80">My Account</Link>
            <Link href="/pricing" className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white">Pricing</Link>
          </nav>
        </header>

        <section className="mb-8 mt-10 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">BILLING & SUBSCRIPTION</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Your BillChaser plan</h1>
          <p className="mt-4 text-violet-100/60">
            Review your plan details and subscription status. {billing?.checkoutEnabled ? "Choose or manage your subscription securely." : "New subscriptions will open once payment-provider verification is complete."}
          </p>
        </section>

        {notice ? (
          <div role="status" className="mb-6 rounded-2xl border border-violet-300/20 bg-violet-500/10 p-4 text-sm text-violet-100">{notice}</div>
        ) : null}
        {error ? (
          <div role="alert" className="mb-6 rounded-2xl border border-rose-300/25 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>
        ) : null}

        {billing?.hasPrelaunchAccess && (
          <section className="mb-6 rounded-3xl border border-emerald-300/20 bg-emerald-500/[0.08] p-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
              PRE-LAUNCH ACCESS
            </p>
            <h2 className="mt-3 text-2xl font-bold">
              Your temporary access is active
            </h2>
            <p className="mt-3 text-sm leading-6 text-violet-100/75">
              You can continue using BillChaser during the
              pre-launch period. Your temporary access expires on{" "}
              <strong>
                {formatDate(billing.prelaunchAccessUntil)}
              </strong>.
            </p>
            <p className="mt-2 text-sm text-violet-100/65">
              This is not a paid subscription and does not
              consume your free trial.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-[#180c35]"
            >
              Continue to dashboard
            </Link>
          </section>
        )}

        {billing?.hasSubscriptionAccess && subscription ? (
          <section className="rounded-3xl border border-emerald-300/20 bg-emerald-500/[0.08] p-7 sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">CURRENT SUBSCRIPTION</p>
                <h2 className="mt-2 text-2xl font-bold capitalize">{subscription.plan_interval || "BillChaser"} plan</h2>
              </div>
              <span className="rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold uppercase text-emerald-100">
                {subscription.status}
              </span>
            </div>
            {currentIsTrial ? (
              <p className="mt-5 text-sm leading-6 text-violet-100/75">
                Your free trial ends on <strong className="text-white">{formatDate(subscription.trial_ends_at)}</strong>.
                {subscription.provider_subscription_id
                  ? "Your linked Dodo subscription will renew at the selected plan price after the trial unless you cancel before that date."
                  : "This trial is not linked to a Dodo subscription. BillChaser cannot confirm an automatic renewal or payment method for this trial; contact support before the trial ends."}
              </p>
            ) : (
              <p className="mt-5 text-sm leading-6 text-violet-100/75">
                Your current billing period ends on <strong className="text-white">{formatDate(subscription.current_period_end)}</strong>.
                {subscription.cancel_at_period_end ? " Cancellation is scheduled for the end of this period." : ""}
              </p>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openCustomerPortal}
                disabled={working || !subscription.provider_customer_id}
                className="rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#180c35] transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {working ? "Opening..." : "Manage or cancel subscription"}
              </button>
              <button
                type="button"
                onClick={() => void loadBilling()}
                className="rounded-xl border border-violet-300/20 px-5 py-3.5 text-sm font-semibold text-violet-100/80 hover:bg-white/5"
              >
                Refresh status
              </button>
            </div>
            {!subscription.provider_customer_id ? (
              <p className="mt-3 text-xs text-violet-100/45">Subscription management becomes available after the provider webhook links your customer profile.</p>
            ) : null}
          </section>
        ) : (
          <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-3xl border border-emerald-300/20 bg-emerald-500/[0.08] p-7 sm:p-8">
              {billing?.checkoutEnabled ? (
                <>
                  <span className="inline-flex rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">
                    {selectedPlanHasTrial ? "7 days free" : "Paid subscription"}
                  </span>
                  <h2 className="mt-4 text-2xl font-bold">
                    {selectedPlanHasTrial
                      ? "Your first 7 days on the monthly plan are free."
                      : "Continue with a paid subscription."}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-violet-100/70">
                    {selectedPlanHasTrial
                      ? "A payment method is collected securely by Dodo Payments. Your monthly subscription renews automatically after the 7-day trial unless you cancel before it ends."
                      : selectedPlan === "annual"
                        ? "The annual plan costs $89 per year and does not include a free trial. Payment is collected at checkout. Your subscription renews annually unless cancelled."
                        : "Dodo Payments will collect the $9 monthly subscription payment at checkout. You can manage or cancel your subscription through the customer portal."}
                  </p>
                  <p className="mt-5 text-xs leading-5 text-violet-100/45">
                    {selectedPlanHasTrial
                      ? "No subscription charge is taken today. The recurring charge starts after the 7-day trial."
                      : selectedPlan === "annual"
                        ? "Annual membership is billed immediately. A 7-day free trial is available only on the monthly plan for eligible customers."
                        : "This account is not eligible for an additional free trial."}
                  </p>
                </>
              ) : (
                <>
                  <span className="inline-flex rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-200">
                    Subscriptions opening soon
                  </span>
                  <h2 className="mt-4 text-2xl font-bold">We're preparing secure subscription checkout.</h2>
                  <p className="mt-3 text-sm leading-6 text-violet-100/70">
                    You can review the plans below, but new subscriptions and payments are not available yet while BillChaser completes payment-provider verification.
                  </p>
                  <p className="mt-5 text-xs leading-5 text-violet-100/45">
                    Displayed prices are $9/month and $89/year. No payment will be collected at this time.
                  </p>
                </>
              )}
            </div>

            <div className="rounded-3xl border border-violet-300/20 bg-white/[0.045] p-7 sm:p-8">
              <h2 className="text-xl font-bold">Choose your plan</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlan("monthly")}
                  aria-pressed={selectedPlan === "monthly"}
                  style={selectedPlan === "monthly" ? { border: "2px solid #0875df", boxShadow: "0 0 0 2px #0875df", backgroundColor: "rgba(8, 117, 223, 0.10)" } : { borderWidth: 2 }}
                  disabled={working || !billing?.checkoutEnabled}
                  className={selectedPlan === "monthly"
                    ? "rounded-2xl border border-violet-300/60 bg-violet-500/20 p-5 text-left disabled:cursor-not-allowed disabled:opacity-60"
                    : "rounded-2xl border border-violet-300/15 bg-white/[0.025] p-5 text-left hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-60"}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-violet-200"><span>Monthly</span><span aria-hidden="true" style={{ color: selectedPlan === "monthly" ? "#0875df" : "inherit" }}>{selectedPlan === "monthly" ? "✓ Selected" : "○"}</span></span>
                  <span className="mt-2 block text-4xl font-black">$9</span>
                  <span className="text-xs text-violet-100/50">per month - 7-day trial for eligible customers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlan("annual")}
                  aria-pressed={selectedPlan === "annual"}
                  style={selectedPlan === "annual" ? { border: "2px solid #0875df", boxShadow: "0 0 0 2px #0875df", backgroundColor: "rgba(8, 117, 223, 0.10)" } : { borderWidth: 2 }}
                  disabled={working || !billing?.checkoutEnabled}
                  className={selectedPlan === "annual"
                    ? "rounded-2xl border border-violet-300/60 bg-violet-500/20 p-5 text-left disabled:cursor-not-allowed disabled:opacity-60"
                    : "rounded-2xl border border-violet-300/15 bg-white/[0.025] p-5 text-left hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-60"}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-violet-200"><span>Annual · Best value</span><span aria-hidden="true" style={{ color: selectedPlan === "annual" ? "#0875df" : "inherit" }}>{selectedPlan === "annual" ? "✓ Selected" : "○"}</span></span>
                  <span className="mt-2 block text-4xl font-black">$89</span>
                  <span className="text-xs text-violet-100/50">per year · save $19 · no free trial</span>
                </button>
              </div>
              <button
                type="button"
                onClick={startCheckout}
                disabled={working || !billing?.checkoutEnabled}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-violet-950/40 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {!billing?.checkoutEnabled
                  ? "Subscriptions opening soon"
                  : working
                    ? "Preparing secure checkout..."
                    : selectedPlanHasTrial
                      ? "Start 7-day free trial - Monthly"
                      : `Continue to checkout · ${selectedPlan === "annual" ? "Annual" : "Monthly"} →`}
              </button>
              <p className="mt-4 text-center text-xs leading-5 text-violet-100/40">
                {billing?.checkoutEnabled
                  ? "Secure checkout is hosted by Dodo Payments. Your payment details are not stored by BillChaser."
                  : "Subscription checkout is not available yet. No payment will be collected at this time."}
              </p>
            </div>
          </section>
        )}

        <p className="mt-8 text-center text-xs text-violet-100/35">
          Need help? <a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Billing%20Support" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">Contact the founder</a>.
        </p>
      </div>
    </main>
  );
}
