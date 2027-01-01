"use client";


import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

export default function AccountPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAccount() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      if (!cancelled) {
        setEmail(data.user.email || "");
        setCreatedAt(
          data.user.created_at
            ? new Date(data.user.created_at).toLocaleDateString()
            : ""
        );
        setLoading(false);
      }
    }

    loadAccount();

    return () => {
      cancelled = true;
    };
  }, [router, supabase]);

  if (loading) {
    return (
      <main className="bc-workspace flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
        Loading your account...
      </main>
    );
  }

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
            <Link href="/dashboard" className="inline-flex items-center gap-3">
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
            <Link href="/dashboard" className={navClass}>Dashboard</Link>
            <Link href="/invoices" className={navClass}>My Invoices</Link>
            <Link href="/customers" className={navClass}>Clients</Link>
            <Link href="/settings/reminders" className={navClass}>Settings</Link>
            <Link
              href="/account"
              aria-current="page"
              className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white"
            >
              My Account
            </Link>
            <Link href="/pricing" className={navClass}>Pricing</Link>
          </nav>
        </header>

        <SponsorBar />

        <section className="mb-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">YOUR ACCOUNT</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Account details</h1>
          <p className="mt-4 text-violet-100/60">Manage your BillChaser account and workspace.</p>
        </section>

        <section className="mt-10 max-w-2xl rounded-3xl border border-violet-300/20 bg-white/[0.045] p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">SIGNED-IN ACCOUNT</p>
          <h2 className="mt-5 text-xl font-semibold">Email address</h2>
          <p className="mt-2 break-all text-violet-100/70">{email}</p>
          {createdAt ? (
            <>
              <div className="my-7 h-px bg-white/10" />
              <h2 className="text-sm font-semibold text-violet-100/60">Account created</h2>
              <p className="mt-2 text-violet-100/80">{createdAt}</p>
            </>
          ) : null}
          <div className="mt-8 rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-4">
            <p className="font-semibold text-violet-200">BillChaser subscription plans</p>
            <p className="mt-1 text-sm text-violet-100/65">Eligible new customers get a 7-day free trial on the $9 monthly plan. Your payment method is charged after the trial unless you cancel before it ends. The $89 annual plan is charged immediately and does not include a free trial. Manage your plan or cancellation from Billing.</p>
            <Link href="/billing" className="mt-3 inline-flex text-sm font-semibold text-violet-200 underline underline-offset-4">Manage billing →</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
