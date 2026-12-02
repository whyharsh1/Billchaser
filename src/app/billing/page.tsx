
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

type Subscription = {
  plan_interval: "monthly" | "annual" | null;
  status: string;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  intro_offer_applied: boolean;
  intro_price: number | null;
  renewal_price: number | null;
  currency: string;
  first_paid_at: string | null;
};

export default function BillingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingPlan, setStartingPlan] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadBilling = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      setEmail(session.user.email || "");

      const response = await fetch("/api/billing/subscription", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load billing.");
      }

      setSubscription(result.subscription || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load billing."
      );
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  async function startTrial(planInterval: "monthly" | "annual") {
    setStartingPlan(planInterval);
    setMessage("");
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/billing/subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          planInterval,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to start your trial.");
      }

      setMessage(result.message || "Your free trial has started!");
      await loadBilling();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setStartingPlan("");
    }
  }

  const hasTrial = subscription?.status === "trialing";
  const hasActiveSubscription =
    subscription?.status === "active" ||
    subscription?.status === "past_due";

  const canStartTrial = !subscription;

  const formatDate = (value: string | null | undefined) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleString(undefined, {
      dateStyle: "long",
      timeStyle: "short",
    });
  };

  const features = [
    "Outstanding payment tracking",
    "Automated payment reminders",
    "Customer and client management",
    "Track paid and overdue invoices",
    "Custom reminder scheduling",
    "Multiple currency support",
    "Invoice payment tracking",
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
        Loading your billing...
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#17042d] text-white">
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-600/20 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <header className="flex flex-col gap-7 border-b border-violet-300/15 pb-8 xl:flex-row xl:items-center xl:justify-between">
          <Link href="/dashboard" className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8b20f5] text-3xl font-black">
              B
            </span>
            <span>
              <span className="block text-3xl font-black tracking-tight">
                BillChaser<span className="text-violet-300">.</span>
              </span>
              <span className="mt-1 block text-sm text-violet-200/60">
                Your business payments, under control.
              </span>
            </span>
          </Link>

          <nav className="flex flex-wrap gap-2">
            {[
              ["Dashboard", "/dashboard"],
              ["My Invoices", "/invoices"],
              ["Clients", "/customers"],
              ["Settings", "/settings"],
              ["Email Management", "/settings/email"],
              ["My Account", "/account"],
              ["Billing", "/billing"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  href === "/billing"
                    ? "border-violet-400/50 bg-violet-600/30 text-white"
                    : "border-violet-300/15 bg-white/[0.04] text-violet-100/75 hover:bg-white/[0.09]"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <section className="border-b border-violet-300/15 py-16 sm:py-20">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.35em] text-violet-300">
            BILLING & SUBSCRIPTION
          </p>
          <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-6xl">
            Invest in your
            <span className="block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
              business growth.
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-violet-100/65 sm:text-lg">
            Start with seven days free. Choose the plan that works for your
            business.
          </p>
        </section>

        {message && (
          <div className="mt-8 rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-5 text-emerald-200">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-2xl border border-red-300/30 bg-red-500/10 p-5 text-red-200">
            {error}
          </div>
        )}

        <section className="my-10 rounded-3xl border border-violet-300/20 bg-violet-600/10 p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-300">
            YOUR ACCOUNT
          </p>

          <h2 className="mt-3 text-2xl font-bold">
            Current Subscription
          </h2>

          <p className="mt-2 break-all text-sm text-violet-200/60">
            {email}
          </p>

          {!subscription && (
            <div className="mt-5">
              <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-2 text-sm font-bold text-amber-200">
                Free account — no active trial
              </span>
              <p className="mt-4 text-sm text-violet-200/60">
                Choose a plan below to start your seven-day free trial.
              </p>
            </div>
          )}

          {subscription && (
            <div className="mt-5 space-y-3">
              <p>
                Status:{" "}
                <strong className="capitalize text-violet-200">
                  {subscription.status.replaceAll("_", " ")}
                </strong>
              </p>
              <p>
                Plan:{" "}
                <strong className="capitalize">
                  {subscription.plan_interval || "Not selected"}
                </strong>
              </p>

              {hasTrial && (
                <>
                  <p className="text-emerald-300">
                    Your seven-day free trial is active.
                  </p>
                  <p className="text-sm text-violet-200/70">
                    Trial ends: {formatDate(subscription.trial_ends_at)}
                  </p>
                </>
              )}

              {(hasActiveSubscription ||
                subscription.status === "expired" ||
                subscription.status === "canceled") && (
                <p className="text-sm text-violet-200/70">
                  {hasActiveSubscription
                    ? "Your paid subscription is recorded."
                    : "Your previous subscription is no longer active."}
                </p>
              )}

              {subscription.intro_offer_applied && (
                <p className="text-sm text-violet-200/70">
                  Introductory price: ${subscription.intro_price} ·
                  Renewal price: ${subscription.renewal_price}
                </p>
              )}
            </div>
          )}
        </section>

        <section className="mb-9 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">
            CHOOSE YOUR PLAN
          </p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">
            Seven days on us.
          </h2>
          <p className="mt-3 text-sm text-violet-200/65">
            The same seven-day free trial applies to both plans.
          </p>
        </section>

        <section className="grid gap-7 lg:grid-cols-2">
          <div className="flex flex-col rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-500/15 to-[#19052e] p-8 sm:p-10">
            <span className="w-fit rounded-full border border-violet-300/25 bg-violet-400/10 px-4 py-2 text-xs font-bold uppercase text-violet-200">
              Monthly Plan
            </span>

            <h3 className="mt-8 text-2xl font-bold">Monthly</h3>
            <p className="mt-2 text-sm text-violet-200/60">
              Flexibility for your growing business.
            </p>

            <div className="mt-8 text-5xl font-black">$9</div>
            <p className="mt-2 text-sm text-violet-200/70">
              First paid month, after your free trial.
            </p>
            <p className="mt-2 text-sm text-violet-200/70">
              Then <strong className="text-white">$15/month</strong> on renewal.
            </p>

            <div className="my-8 h-px bg-violet-300/15" />

            <ul className="flex-1 space-y-4">
              {features.map((feature) => (
                <li key={feature} className="flex gap-3 text-sm text-violet-100/80">
                  <span className="text-violet-300">✓</span>
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-4 text-center">
              <p className="font-bold text-emerald-200">7 DAYS FREE</p>
              <p className="mt-1 text-xs text-emerald-100/70">
                No payment collected during this test stage.
              </p>
            </div>

            <button
              type="button"
              onClick={() => startTrial("monthly")}
              disabled={!canStartTrial || Boolean(startingPlan)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {startingPlan === "monthly"
                ? "Starting trial..."
                : hasTrial
                  ? "Trial Already Active"
                  : hasActiveSubscription
                    ? "Subscription Already Active"
                    : "Start 7-Day Free Trial"}
            </button>
          </div>

          <div className="flex flex-col rounded-3xl border border-fuchsia-400/40 bg-gradient-to-br from-fuchsia-500/15 to-[#19052e] p-8 sm:p-10">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-4 py-2 text-xs font-bold uppercase text-fuchsia-200">
                Annual Plan
              </span>
              <span className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-[10px] font-black uppercase">
                Best Value
              </span>
            </div>

            <h3 className="mt-8 text-2xl font-bold">Yearly</h3>
            <p className="mt-2 text-sm text-violet-200/60">
              More convenience with annual billing.
            </p>

            <div className="mt-8 text-5xl font-black">$89</div>
            <p className="mt-2 text-sm text-violet-200/70">
              First paid year, after your free trial.
            </p>
            <p className="mt-2 text-sm text-violet-200/70">
              Then <strong className="text-white">$130/year</strong> on renewal.
            </p>

            <div className="my-8 h-px bg-fuchsia-300/15" />

            <ul className="flex-1 space-y-4">
              {features.map((feature) => (
                <li key={feature} className="flex gap-3 text-sm text-violet-100/80">
                  <span className="text-fuchsia-300">✓</span>
                  {feature}
                </li>
              ))}
              <li className="flex gap-3 text-sm text-violet-100/80">
                <span className="text-fuchsia-300">✓</span>
                One payment for the full year
              </li>
            </ul>

            <div className="mt-8 rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-4 text-center">
              <p className="font-bold text-emerald-200">7 DAYS FREE</p>
              <p className="mt-1 text-xs text-emerald-100/70">
                No payment collected during this test stage.
              </p>
            </div>

            <button
              type="button"
              onClick={() => startTrial("annual")}
              disabled={!canStartTrial || Boolean(startingPlan)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {startingPlan === "annual"
                ? "Starting trial..."
                : hasTrial
                  ? "Trial Already Active"
                  : hasActiveSubscription
                    ? "Subscription Already Active"
                    : "Start 7-Day Free Trial"}
            </button>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-violet-300/15 bg-white/[0.035] p-6">
          <h3 className="font-bold">A note about billing</h3>
          <p className="mt-2 text-sm leading-7 text-violet-200/60">
            Your seven-day trial is recorded in your account. Payment
            collection and automatic paid renewals are not enabled yet.
            The displayed prices are your planned introductory and renewal
            prices. No payment is collected during this testing stage.
          </p>
        </section>

        <footer className="mt-14 border-t border-violet-300/10 py-8 text-center">
          <Link href="/dashboard" className="text-lg font-black">
            BillChaser<span className="text-violet-300">.</span>
          </Link>
          <p className="mt-2 text-xs text-violet-200/40">
            Stop Chasing Payments. Start Getting Paid.
          </p>
        </footer>
      </div>
    </main>
  );
}
