
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

export default function BillingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAccount() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setEmail(data.user.email || "");
      setLoading(false);
    }

    loadAccount();
  }, [router]);

  const navItems = [
    ["Dashboard", "/dashboard"],
    ["My Invoices", "/invoices"],
    ["Clients", "/customers"],
    ["Settings", "/settings"],
    ["My Account", "/account"],
    ["Billing", "/billing"],
  ];

  const features = [
    "Create and manage invoices",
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
      {/* Northern lights inspired background */}
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[350px] w-[350px] rounded-full bg-purple-500/15 blur-[130px]" />

      <div className="relative mx-auto max-w-7xl px-5 py-9 sm:px-8">

        {/* BRAND HEADER */}
        <header className="flex flex-col gap-7 border-b border-violet-300/15 pb-8 xl:flex-row xl:items-center xl:justify-between">
          <Link href="/dashboard" className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8b20f5] text-3xl font-black shadow-[0_0_35px_rgba(139,32,245,0.4)]">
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
            {navItems.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  href === "/billing"
                    ? "border-violet-400/50 bg-violet-600/30 text-white shadow-[0_0_20px_rgba(139,32,245,0.15)]"
                    : "border-violet-300/15 bg-white/[0.04] text-violet-100/75 hover:border-violet-300/40 hover:bg-white/[0.09]"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </header>

        {/* HERO */}
        <section className="relative overflow-hidden border-b border-violet-300/15 py-16 sm:py-20">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-[100px]" />

          <div className="relative max-w-3xl">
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
              Simple, transparent pricing. Spend less time chasing payments
              and more time growing your business.
            </p>
          </div>
        </section>

        {/* CURRENT SUBSCRIPTION */}
        <section className="my-10 rounded-3xl border border-violet-300/20 bg-gradient-to-r from-violet-600/15 via-purple-500/[0.08] to-fuchsia-500/10 p-7 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-300">
                YOUR ACCOUNT
              </p>

              <h2 className="mt-3 text-2xl font-bold">
                Current Subscription
              </h2>

              <p className="mt-2 break-all text-sm text-violet-200/60">
                {email}
              </p>

              <p className="mt-4 text-sm text-violet-100/60">
                You are currently using the free account.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-300/20 bg-amber-400/10 px-6 py-4">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                No active subscription
              </div>
              <p className="mt-2 text-xs text-amber-100/55">
                Choose a plan to get started.
              </p>
            </div>
          </div>
        </section>

        {/* PRICING INTRO */}
        <section className="mb-9 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">
            CHOOSE YOUR PLAN
          </p>

          <h2 className="mt-4 text-3xl font-black sm:text-4xl">
            Simple pricing. Powerful results.
          </h2>

          <p className="mt-3 text-sm text-violet-200/55">
            Start small and scale as your business grows.
          </p>
        </section>

        {/* PRICING CARDS */}
        <section className="grid gap-7 lg:grid-cols-2">

          {/* MONTHLY */}
          <div className="group relative flex flex-col overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-500/[0.13] via-[#240b42]/90 to-[#19052e]/95 p-8 shadow-2xl shadow-black/25 transition duration-300 hover:-translate-y-1 hover:border-violet-400/50 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-violet-500/15 blur-[80px] transition group-hover:bg-violet-500/25" />

            <div className="relative flex-1">
              <span className="rounded-full border border-violet-300/25 bg-violet-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-violet-200">
                Monthly Plan
              </span>

              <h3 className="mt-8 text-2xl font-bold">
                Monthly
              </h3>

              <p className="mt-2 text-sm text-violet-200/55">
                Flexibility for your growing business.
              </p>

              <div className="mt-8 flex items-end gap-2">
                <span className="text-6xl font-black tracking-tight">
                  $9
                </span>
                <span className="pb-2 text-sm text-violet-200/60">
                  / first month
                </span>
              </div>

              <p className="mt-3 text-sm text-violet-200/70">
                Then <strong className="text-white">$15/month</strong> on renewal.
              </p>

              <div className="my-8 h-px bg-violet-300/15" />

              <p className="mb-5 text-xs font-bold uppercase tracking-wider text-violet-300">
                EVERYTHING YOU NEED
              </p>

              <ul className="space-y-4">
                {features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm text-violet-100/80">
                    <span className="font-bold text-violet-300">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              disabled
              className="mt-10 w-full cursor-not-allowed rounded-xl border border-violet-300/20 bg-violet-500/15 px-6 py-4 text-sm font-bold text-violet-200/60"
            >
              Payments Coming Soon
            </button>
          </div>

          {/* ANNUAL */}
          <div className="group relative flex flex-col overflow-hidden rounded-3xl border border-fuchsia-400/40 bg-gradient-to-br from-fuchsia-500/[0.15] via-violet-600/[0.12] to-[#19052e]/95 p-8 shadow-[0_20px_80px_rgba(120,30,180,0.12)] transition duration-300 hover:-translate-y-1 hover:border-fuchsia-300/70 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-[90px] transition group-hover:bg-fuchsia-500/30" />

            <div className="absolute right-7 top-7 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-[10px] font-black uppercase tracking-wider shadow-lg shadow-fuchsia-950/30">
              Best Value
            </div>

            <div className="relative flex-1">
              <span className="rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-fuchsia-200">
                Annual Plan
              </span>

              <h3 className="mt-8 text-2xl font-bold">
                Yearly
              </h3>

              <p className="mt-2 text-sm text-violet-200/55">
                More convenience with annual billing.
              </p>

              <div className="mt-8 flex items-end gap-2">
                <span className="text-6xl font-black tracking-tight">
                  $89
                </span>
                <span className="pb-2 text-sm text-violet-200/60">
                  / first year
                </span>
              </div>

              <p className="mt-3 text-sm text-violet-200/70">
                Then <strong className="text-white">$130/year</strong> on renewal.
              </p>

              <div className="my-8 h-px bg-fuchsia-300/15" />

              <p className="mb-5 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                EVERYTHING IN MONTHLY
              </p>

              <ul className="space-y-4">
                {features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm text-violet-100/80">
                    <span className="font-bold text-fuchsia-300">✓</span>
                    {feature}
                  </li>
                ))}
                <li className="flex gap-3 text-sm text-violet-100/80">
                  <span className="font-bold text-fuchsia-300">✓</span>
                  One payment for the full year
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled
              className="mt-10 w-full cursor-not-allowed rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 text-sm font-bold text-white opacity-60"
            >
              Payments Coming Soon
            </button>
          </div>
        </section>

        {/* BILLING NOTE */}
        <section className="mt-10 rounded-2xl border border-violet-300/15 bg-white/[0.035] p-6">
          <h3 className="font-bold text-white">
            A note about billing
          </h3>

          <p className="mt-2 text-sm leading-7 text-violet-200/55">
            These are the planned introductory prices. Your account does not
            currently have an active paid subscription. Payment processing
            will be activated after we integrate the payment gateway.
            No payment is collected from this page.
          </p>
        </section>

        {/* FOOTER */}
        <footer className="mt-14 border-t border-violet-300/10 py-8 text-center">
          <Link href="/dashboard" className="text-lg font-black tracking-tight">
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
