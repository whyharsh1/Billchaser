"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { createClient } from "../lib/supabase";

type ReminderActivity = {
  id: string;
  invoice_id: string;
  invoice_number: string;
  customer_name: string;
  reminder_type: string;
  recipient_email: string | null;
  status: string;
  sent_at: string | null;
  created_at: string;
  resend_email_id: string | null;
  error_message: string | null;
  email_subject: string | null;
  email_body: string | null;
};

function formatDateTime(value: string | null) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatReminderType(value: string) {
  if (value.startsWith("manual_")) return "Manual reminder";
  if (value === "on_due_date") return "Due-date reminder";
  const before = value.match(/^before_(\d+)_days$/);
  if (before) return before[1] + " day(s) before due date";
  const after = value.match(/^after_(\d+)_days$/);
  if (after) return after[1] + " day(s) overdue reminder";
  return value.replace(/_/g, " ");
}

function statusLabel(value: string) {
  if (value === "sent") return "Sent to Resend";
  if (value === "failed") return "Failed";
  return value.replace(/_/g, " ");
}

function statusClass(value: string) {
  if (value === "sent") return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
  if (value === "failed") return "border-rose-400/25 bg-rose-400/10 text-rose-300";
  return "border-amber-400/25 bg-amber-400/10 text-amber-200";
}

export default function EmailActivityPage() {
  const supabase = useMemo(() => createClient(), []);
  const [history, setHistory] = useState<ReminderActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!session?.access_token) throw new Error("Please log in to view email activity.");

      const response = await fetch("/api/reminder-history", {
        headers: { Authorization: "Bearer " + session.access_token },
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load email activity.");
      }

      setHistory(Array.isArray(result.history) ? result.history : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load email activity.");
      setHistory([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#17042d] px-4 py-7 text-white sm:px-6 lg:px-10">
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />

      <div className="relative mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-violet-300/15 pb-7">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark size="md" />
            <span className="text-2xl font-black text-white">
              BillChaser<span className="text-violet-300">.</span>
            </span>
          </Link>
          <nav className="flex flex-wrap gap-2">
            <Link href="/dashboard" className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold">Dashboard</Link>
            <Link href="/invoices" className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold">My Invoices</Link>
            <Link href="/settings/reminders" className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold">Reminder Settings</Link>
            <Link href="/reminder-history" className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-5 py-3 text-sm font-semibold text-white">Email Reminder History</Link>
          </nav>
        </header>

        <SponsorBar />

        <section className="mb-8 mt-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">Workspace activity</p>
            <h1 className="text-4xl font-extrabold tracking-tight">Email Reminder History</h1>
            <p className="mt-3 max-w-2xl text-sm text-violet-100/60">
              See which customers received reminder emails, when each reminder was attempted, and whether Resend accepted or rejected the request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHistory(true)}
            disabled={refreshing || loading}
            className="rounded-xl border border-violet-300/25 bg-violet-500/15 px-5 py-3 text-sm font-bold text-white hover:bg-violet-500/25 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh history"}
          </button>
        </section>

        {error ? (
          <div className="mb-6 rounded-xl border border-rose-400/25 bg-rose-500/10 px-5 py-4 text-sm text-rose-200">{error}</div>
        ) : null}

        {loading ? (
          <div className="rounded-3xl border border-violet-300/15 bg-[#240b42]/80 p-10 text-center text-violet-100/60">Loading email activity...</div>
        ) : history.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-violet-300/20 bg-[#240b42]/60 p-10 text-center">
            <h2 className="text-lg font-bold text-white">No reminder activity yet</h2>
            <p className="mt-2 text-sm text-violet-100/50">Sent and failed reminder attempts will appear here.</p>
            <Link href="/invoices" className="mt-5 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white">View invoices</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item) => (
              <article key={item.id} className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-5 shadow-xl sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-200/45">{formatReminderType(item.reminder_type)}</p>
                    <h2 className="mt-2 break-words text-lg font-bold text-white">{item.invoice_number} · {item.customer_name}</h2>
                    <p className="mt-2 break-all text-sm text-violet-100/70">To: {item.recipient_email || "Recipient unavailable"}</p>
                    <p className="mt-1 text-xs text-violet-100/45">{formatDateTime(item.sent_at || item.created_at)}</p>
                  </div>
                  <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${statusClass(item.status)}`}>
                    {statusLabel(item.status)}
                  </span>
                </div>
                {item.email_subject ? <p className="mt-4 text-sm font-semibold text-violet-100">Subject: {item.email_subject}</p> : null}
                {item.error_message ? <p className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">Failure reason: {item.error_message}</p> : null}
                {item.email_body ? (
                  <details className="mt-4 rounded-xl border border-violet-300/15 bg-[#17042d]/60 p-4">
                    <summary className="cursor-pointer text-sm font-semibold text-violet-100">View email content</summary>
                    <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-violet-100/70">{item.email_body}</pre>
                  </details>
                ) : null}
                <div className="mt-4">
                  <Link href={`/invoices/${item.invoice_id}/details#email-reminder-history`} className="text-xs font-bold text-violet-200 underline underline-offset-4">Open invoice history ↗</Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <footer className="py-8 text-center text-xs text-violet-100/35">BillChaser — Stop Chasing Payments. Start Getting Paid.</footer>
      </div>
    </main>
  );
}
