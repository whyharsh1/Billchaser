"use client";

import Link from "next/link";
import BrandMark from "../components/BrandMark";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../lib/supabase";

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

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const { data } = await supabase.auth.getUser();
        if (!cancelled) setSignedIn(Boolean(data.user));
      } catch {
        if (!cancelled) setSignedIn(false);
      }
    }

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session?.user));
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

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
            <Link href={signedIn ? "/dashboard" : "/"} className="inline-flex items-center gap-3">
              <BrandMark size="md" />
              <span className="text-3xl font-extrabold tracking-tight text-white">
                BillChaser<span className="text-violet-300">.</span>
              </span>
            </Link>
            <p className="mt-2 text-sm text-violet-100/55">
              Your business payments, under control.
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            {signedIn ? (
              <>
                <Link href="/dashboard" className={navClass}>Dashboard</Link>
                <Link href="/invoices" className={navClass}>My Invoices</Link>
                <Link href="/customers" className={navClass}>Clients</Link>
                <Link href="/settings/reminders" className={navClass}>Settings</Link>
                <Link href="/account" className={navClass}>My Account</Link>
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
                <Link href="/" className={navClass}>Home</Link>
                <Link href="/login" className={navClass}>Log in</Link>
                <Link href="/signup" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#180c35] transition hover:bg-violet-100">Create account</Link>
              </>
            )}
          </nav>
        </header>

        <section className="mb-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">BILLCHASER PRICING</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Simple pricing. Less payment chasing.</h1>
          <p className="mt-4 text-violet-100/60">
            Choose monthly flexibility or save with an annual plan. Subscription checkout will open once BillChaser completes payment-provider verification.
          </p>
        </section>

        <section className="mb-8 flex flex-col justify-between gap-5 rounded-3xl border border-violet-300/20 bg-violet-500/[0.08] p-6 sm:flex-row sm:items-center sm:p-7">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-200">
              Subscriptions opening soon
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">We're preparing secure subscription checkout.</h2>
            <p className="mt-2 text-sm leading-6 text-violet-100/65">
              You can review the plans and pricing now. New subscriptions and payments will become available once payment-provider verification is complete.
            </p>
          </div>
          <button type="button" disabled aria-disabled="true" className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-xl bg-white/15 px-5 py-3.5 text-sm font-bold text-white/55">
            Subscriptions opening soon
          </button>
        </section>

        <section className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          <article className="rounded-3xl border border-violet-300/20 bg-white/[0.045] p-7 sm:p-9">
            <p className="text-sm font-semibold text-violet-200">Monthly plan</p>
            <div className="mt-5 flex items-end gap-2">
              <span className="text-6xl font-semibold tracking-tight">$9</span>
              <span className="pb-2 text-sm text-violet-100/55">/ month</span>
            </div>
            <p className="mt-3 text-sm text-violet-100/55">Subscription checkout will open once payment-provider verification is complete.</p>
            <ul className="mt-8 space-y-3 text-sm text-violet-50/80">
              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2"><span className="text-violet-300">✓</span>{feature}</li>
              ))}
            </ul>
            <button type="button" disabled aria-disabled="true" className="mt-9 inline-flex w-full cursor-not-allowed justify-center rounded-xl border border-violet-300/20 px-4 py-3 text-sm font-bold text-violet-100/50">
              Subscriptions opening soon
            </button>
          </article>

          <article className="relative rounded-3xl border border-violet-400/50 bg-gradient-to-br from-violet-500/20 to-fuchsia-500/10 p-7 shadow-[0_0_55px_rgba(139,92,246,0.14)] sm:p-9">
            <span className="absolute right-6 top-6 rounded-full border border-violet-300/30 bg-violet-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-100">Best value</span>
            <p className="text-sm font-semibold text-violet-200">Annual plan</p>
            <div className="mt-5 flex items-end gap-2">
              <span className="text-6xl font-semibold tracking-tight">$89</span>
              <span className="pb-2 text-sm text-violet-100/55">/ year</span>
            </div>
            <p className="mt-3 text-sm text-violet-100/65">Subscription checkout will open once payment-provider verification is complete. About $7.42 per month. Save $19 compared with monthly billing.</p>
            <ul className="mt-8 space-y-3 text-sm text-violet-50/85">
              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2"><span className="text-violet-200">✓</span>{feature}</li>
              ))}
              <li className="flex gap-2"><span className="text-violet-200">✓</span>One payment for 12 months</li>
            </ul>
            <button type="button" disabled aria-disabled="true" className="mt-9 inline-flex w-full cursor-not-allowed justify-center rounded-xl bg-violet-600/45 px-4 py-3 text-sm font-bold text-white/60">
              Subscriptions opening soon
            </button>
          </article>
        </section>

        <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-amber-300/20 bg-amber-500/[0.07] p-5 text-sm leading-6 text-amber-100/80">
          <strong className="text-amber-100">Subscriptions opening soon.</strong>{" "}
          The displayed plans are $9/month and $89/year. Subscription checkout is temporarily unavailable while BillChaser completes payment-provider verification; no payments are currently being accepted.
        </section>

        <section className="mx-auto mt-12 max-w-4xl text-center">
          <p className="text-sm text-violet-100/55">Questions about plans?</p>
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
            <a href={sponsorEmailUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
              Explore sponsorship options
            </a>.
          </p>
        </section>

        <footer className="mt-16 border-t border-violet-200/15 py-7 text-center text-xs text-violet-100/35">
          © 2026 BillChaser. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
