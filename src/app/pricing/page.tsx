"use client";

import Link from "next/link";
import BrandMark from "../components/BrandMark";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../lib/supabase";

type BillingPlan = "monthly" | "annual";

type PricingBillingStatus = {
  hasAccess: boolean;
  hasSubscriptionAccess: boolean;
  hasPrelaunchAccess: boolean;
  prelaunchAccessUntil: string | null;
  checkoutEnabled: boolean;
  trialEligible: boolean;
  subscription: {
    plan_interval: BillingPlan | null;
    status: string;
    trial_ends_at: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  } | null;
};

const featureList = [
  "Invoice creation and management",
  "Customer and payment tracking",
  "Scheduled payment reminders",
  "Custom reminder email templates",
  "Email activity and delivery tracking",
  "Multi-currency support",
];

const sponsorEmailUrl =
  "https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Sponsorship%20Opportunity";

export default function PricingPage() {
  const supabase = useMemo(() => createClient(), []);

  const [signedIn, setSignedIn] = useState(false);

  const [billing, setBilling] =
    useState<PricingBillingStatus | null>(null);

  const [billingLoading, setBillingLoading] =
    useState(true);

  const [billingError, setBillingError] =
    useState(false);

  useEffect(() => {
    let cancelled = false;
    let requestVersion = 0;

    async function loadBilling(accessToken?: string) {
      const version = ++requestVersion;

      if (cancelled) return;

      setSignedIn(Boolean(accessToken));
      setBilling(null);
      setBillingError(false);
      setBillingLoading(true);

      try {
        if (!accessToken) return;

        const response = await fetch(
          "/api/billing/subscription",
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Billing lookup failed.");
        }

        const result =
          (await response.json()) as PricingBillingStatus;

        if (!cancelled && version === requestVersion) {
          setBilling(result);
        }
      } catch {
        if (!cancelled && version === requestVersion) {
          setBillingError(true);
        }
      } finally {
        if (!cancelled && version === requestVersion) {
          setBillingLoading(false);
        }
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        void loadBilling(session?.access_token);
      }
    );

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const hasAccess =
    billing?.hasSubscriptionAccess === true;

  const hasPrelaunchAccess =
    billing?.hasPrelaunchAccess === true;

  const checkoutEnabled =
    billing?.checkoutEnabled === true;

  const currentPlan = hasAccess
    ? billing?.subscription?.plan_interval
    : null;

  const isTrial =
    hasAccess &&
    billing?.subscription?.status === "trialing";

  const isPastDue =
    billing?.subscription?.status === "past_due";

  const cancellationScheduled =
    hasAccess &&
    billing?.subscription?.cancel_at_period_end === true;

  const planName =
    currentPlan === "annual"
      ? "Annual"
      : currentPlan === "monthly"
        ? "Monthly"
        : "BillChaser";

  const membershipEnd = isTrial
    ? billing?.subscription?.trial_ends_at
    : billing?.subscription?.current_period_end;

  const formattedEnd =
    membershipEnd &&
    Number.isFinite(Date.parse(membershipEnd))
      ? new Date(membershipEnd).toLocaleDateString(
          "en-US",
          {
            month: "long",
            day: "numeric",
            year: "numeric",
          }
        )
      : null;

  const checkoutMessage = billingLoading
    ? "Checking subscription availability..."
    : billingError
      ? "Unable to verify subscription availability."
      : hasAccess
        ? "Manage your existing subscription securely."
        : checkoutEnabled
          ? billing?.trialEligible
            ? "Choose monthly with a 7-day free trial, or annual with immediate payment."
            : "Choose your subscription plan."
          : signedIn
            ? "Subscriptions opening soon."
            : "Sign in to check subscription availability.";

  const membershipMessage = isPastDue
    ? "Your subscription payment requires attention. Open Billing to manage your payment details."
    : hasAccess && formattedEnd
      ? `${isTrial ? "Your trial ends" : "Your current billing period ends"} on ${formattedEnd}.`
      : checkoutMessage;

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  function renderPlanAction(plan: BillingPlan) {
    const isCurrentPlan = currentPlan === plan;

    const label = billingLoading
      ? "Checking availability..."
      : isCurrentPlan
        ? "Your current plan"
        : hasAccess
          ? "Manage subscription"
          : billingError
            ? "View billing status"
            : !signedIn
              ? "Sign in to continue"
              : checkoutEnabled
                ? plan === "monthly" && billing?.trialEligible
                  ? "Start 7-day free trial"
                  : "Choose plan"
                : "Subscriptions opening soon";

    const disabled =
      billingLoading ||
      isCurrentPlan ||
      (
        signedIn &&
        !hasAccess &&
        !checkoutEnabled &&
        !billingError
      );

    const className =
      "mt-9 inline-flex w-full items-center justify-center rounded-xl border border-violet-300/25 px-4 py-3 text-sm font-bold";

    if (disabled) {
      return (
        <button
          type="button"
          disabled
          className={`${className} cursor-not-allowed opacity-60`}
        >
          {label}
        </button>
      );
    }

    return (
      <Link
        href={signedIn ? `/billing?plan=${plan}` : `/login?next=${encodeURIComponent(`/billing?plan=${plan}`)}`}
        className={`${className} bg-violet-600 text-white transition hover:bg-violet-500`}
      >
        {label}
      </Link>
    );
  }

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px]">

        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <div>
            <Link
              href={signedIn ? "/dashboard" : "/"}
              className="inline-flex items-center gap-3"
            >
              <BrandMark size="md" />

              <span className="text-3xl font-extrabold tracking-tight text-white">
                BillChaser
                <span className="text-violet-300">.</span>
              </span>
            </Link>

            <p className="mt-2 text-sm text-violet-100/55">
              Your business payments, under control.
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            {signedIn ? (
              <>
                <Link href="/dashboard" className={navClass}>
                  Dashboard
                </Link>

                <Link href="/invoices" className={navClass}>
                  My Invoices
                </Link>

                <Link href="/customers" className={navClass}>
                  Clients
                </Link>

                <Link href="/settings/reminders" className={navClass}>
                  Settings
                </Link>

                <Link href="/account" className={navClass}>
                  My Account
                </Link>

                <Link
                  href="/pricing"
                  aria-current="page"
                  className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white"
                >
                  Pricing
                </Link>
              </>
            ) : (
              <>
                <Link href="/" className={navClass}>
                  Home
                </Link>

                <Link href="/login" className={navClass}>
                  Log in
                </Link>

                <Link
                  href="/signup"
                  className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#180c35] transition hover:bg-violet-100"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
        </header>

        <section className="mb-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">
            BILLCHASER PRICING
          </p>

          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
            Simple pricing. Less payment chasing.
          </h1>

          <p className="mt-4 text-violet-100/60">
            Choose monthly flexibility or save with an annual plan.{" "}
            {checkoutMessage}
          </p>
        </section>

        {hasPrelaunchAccess && (
          <section className="mb-6 rounded-3xl border border-emerald-300/20 bg-emerald-500/[0.08] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
              PRE-LAUNCH ACCESS
            </p>
            <h2 className="mt-3 text-xl font-bold">
              Your temporary access is active
            </h2>
            <p className="mt-2 text-sm leading-6 text-violet-100/75">
              You can continue using BillChaser during
              the pre-launch period. This is not a paid
              membership and does not consume your free trial.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-[#180c35]"
            >
              Continue to dashboard
            </Link>
          </section>
        )}

        <section className="mb-8 flex flex-col justify-between gap-5 rounded-3xl border border-violet-300/20 bg-violet-500/[0.08] p-6 sm:flex-row sm:items-center sm:p-7">

          <div className="max-w-2xl">

            <span className="inline-flex rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-200">
              {billingLoading
                ? "Checking membership"
                : isPastDue
                  ? "Payment attention required"
                  : hasAccess
                    ? isTrial
                      ? "Trial membership"
                      : "Current membership"
                    : checkoutEnabled
                      ? "Subscriptions available"
                      : "BillChaser plans"}
            </span>

            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              {hasAccess
                ? `${planName} membership`
                : "Choose the right plan for your business."}
            </h2>

            <p className="mt-2 text-sm leading-6 text-violet-100/65">
              {membershipMessage}

              {cancellationScheduled &&
                " Cancellation is scheduled for the end of your current period."}
            </p>
          </div>

          {!billingLoading && (
            <Link
              href={signedIn ? "/billing" : "/login"}
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-violet-500"
            >
              {hasAccess || isPastDue
                ? "Manage subscription"
                : signedIn
                  ? "View billing"
                  : "Sign in to continue"}
            </Link>
          )}

        </section>

        <section className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">

          {/* Monthly plan */}

          <article
            className={`relative flex flex-col rounded-3xl border bg-white/[0.045] p-7 sm:p-9 ${
              currentPlan === "monthly"
                ? "border-emerald-500"
                : "border-violet-300/20"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className="text-sm font-semibold text-violet-200">
                Monthly plan
              </p>

              {currentPlan === "monthly" && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Current plan
                </span>
              )}

            </div>

            <div className="mt-5 flex items-end gap-2">
              <span className="text-6xl font-semibold tracking-tight">
                $9
              </span>

              <span className="pb-2 text-sm text-violet-100/55">
                / month
              </span>
            </div>

            <p className="mt-3 text-sm leading-6 text-violet-100/55">
              Flexible monthly billing. Includes a 7-day free trial for eligible customers.
            </p>

            <ul className="mt-8 space-y-3 text-sm text-violet-50/80">
              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="text-violet-300"
                  >
                    {"\u2713"}
                  </span>

                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-auto">
              {renderPlanAction("monthly")}
            </div>

          </article>

          {/* Annual plan */}

          <article
            className={`relative flex flex-col rounded-3xl border bg-gradient-to-br from-violet-500/20 to-fuchsia-500/10 p-7 shadow-[0_0_55px_rgba(139,92,246,0.14)] sm:p-9 ${
              currentPlan === "annual"
                ? "border-emerald-500"
                : "border-violet-400/50"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className="text-sm font-semibold text-violet-200">
                Annual plan
              </p>

              {currentPlan === "annual" ? (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Current plan
                </span>
              ) : (
                <span className="rounded-full border border-violet-300/30 bg-violet-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-100">
                  Best value
                </span>
              )}

            </div>

            <div className="mt-5 flex items-end gap-2">

              <span className="text-6xl font-semibold tracking-tight">
                $89
              </span>

              <span className="pb-2 text-sm text-violet-100/55">
                / year
              </span>

            </div>

            <p className="mt-3 text-sm leading-6 text-violet-100/65">
              About $7.42 per month. Save $19 compared with monthly billing. Billed annually at checkout, with no free trial.
            </p>

            <ul className="mt-8 space-y-3 text-sm text-violet-50/85">

              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="text-violet-200"
                  >
                    {"\u2713"}
                  </span>

                  {feature}
                </li>
              ))}

              <li className="flex gap-2">
                <span
                  aria-hidden="true"
                  className="text-violet-200"
                >
                  {"\u2713"}
                </span>

                One payment for 12 months
              </li>

            </ul>

            <div className="mt-auto">
              {renderPlanAction("annual")}
            </div>

          </article>

        </section>

        {!billingLoading &&
          !billingError &&
          signedIn &&
          !hasAccess &&
          !checkoutEnabled && (
            <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-amber-300/20 bg-amber-500/[0.07] p-5 text-sm leading-6 text-amber-100/80">
              <strong className="text-amber-100">
                New subscriptions are temporarily unavailable.
              </strong>{" "}
              You can review our plans and manage your existing billing details.
            </section>
          )}

        {!billingLoading &&
          !hasAccess &&
          checkoutEnabled &&
          billing?.trialEligible && (
            <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-violet-300/20 bg-violet-500/[0.07] p-5 text-sm leading-6 text-violet-100/80">
              <strong>7-day monthly free trial.</strong>{" "}
              Eligible customers can try the monthly plan before their first subscription payment. Annual membership has no free trial and is billed immediately. Review renewal terms during checkout.
            </section>
          )}

        <section className="mx-auto mt-12 max-w-4xl text-center">

          <p className="text-sm text-violet-100/55">
            Questions about plans?
          </p>

          <a
            href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Pricing%20Question"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-violet-200 underline underline-offset-4 hover:text-white"
          >
            Contact the founder
          </a>

          <p className="mt-6 text-xs text-violet-100/40">
            Interested in a brand partnership?{" "}

            <a
              href={sponsorEmailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-white"
            >
              Explore sponsorship options
            </a>
            .
          </p>

        </section>

        <footer className="mt-16 border-t border-violet-200/15 py-7 text-center text-xs text-violet-100/35">
          {"\u00A9"} 2026 BillChaser. All rights reserved.
        </footer>

      </div>

    </main>
  );
}