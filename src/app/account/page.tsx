"use client";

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
      <main className="flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
        Loading your account...
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#17042d] px-5 py-9 text-white sm:px-8">
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="relative mx-auto max-w-7xl">
        <header className="flex flex-col gap-6 border-b border-violet-300/15 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600 text-2xl font-black">B</span>
            <span className="text-2xl font-black">BillChaser<span className="text-violet-300">.</span></span>
          </Link>
          <nav className="flex flex-wrap gap-2 text-sm">
            <Link href="/dashboard" className="rounded-lg border border-white/10 px-4 py-2.5 text-violet-100/75 hover:bg-white/10">Dashboard</Link>
            <Link href="/invoices" className="rounded-lg border border-white/10 px-4 py-2.5 text-violet-100/75 hover:bg-white/10">Invoices</Link>
            <Link href="/customers" className="rounded-lg border border-white/10 px-4 py-2.5 text-violet-100/75 hover:bg-white/10">Clients</Link>
            <Link href="/settings" className="rounded-lg border border-white/10 px-4 py-2.5 text-violet-100/75 hover:bg-white/10">Settings</Link>
            <Link href="/sponsors" className="rounded-lg border border-violet-400/40 bg-violet-500/15 px-4 py-2.5 font-semibold text-white">Sponsors</Link>
          </nav>
        </header>

        <section className="mt-14 max-w-3xl">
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
            <p className="font-semibold text-emerald-200">BillChaser is free to use.</p>
            <p className="mt-1 text-sm text-emerald-100/65">There is no paid user subscription. Sponsor placements support the platform.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
