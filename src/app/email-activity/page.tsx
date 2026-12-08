
"use client";


import SponsorBar from "../components/SponsorBar";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

type Activity = {
  id: string;
  invoice_id: string;
  invoice_number: string;
  customer_name: string;
  recipient_email: string;
  reminder_type: string;
  reminder_category: string;
  status: string;
  delivery_status: string | null;
  error_message: string | null;
  resend_email_id: string | null;
  due_date: string;
  sent_at: string | null;
  created_at: string;
};


function getDeliveryLabel(status: string | null | undefined) {
  function getDeliveryStyle(status: string | null | undefined) {
  switch (status) {
    case "delivered":
      return "border-emerald-400/30 bg-emerald-500/10 text-emerald-300";

    case "opened":
    case "clicked":
      return "border-sky-400/30 bg-sky-500/10 text-sky-300";

    case "bounced":
    case "failed":
    case "complained":
    case "suppressed":
      return "border-red-400/30 bg-red-500/10 text-red-300";

    case "delayed":
    case "pending":
      return "border-amber-400/30 bg-amber-500/10 text-amber-300";

    default:
      return "border-violet-300/20 bg-violet-500/10 text-violet-200";
  }
}
  const labels: Record<string, string> = {
    sent: "Sent",
    delivered: "Delivered",
    delayed: "Delayed",
    bounced: "Bounced",
    complained: "Spam Complaint",
    opened: "Opened",
    clicked: "Clicked",
    failed: "Failed",
    suppressed: "Suppressed",
    skipped: "Skipped",
    pending: "Pending",
  };

  return labels[status || ""] || "Awaiting delivery update";
}
function getDeliveryStyle(status: string | null | undefined) {
  switch (status) {
    case "delivered":
      return "border-emerald-400/30 bg-emerald-500/10 text-emerald-300";

    case "opened":
    case "clicked":
      return "border-sky-400/30 bg-sky-500/10 text-sky-300";

    case "bounced":
    case "failed":
    case "complained":
    case "suppressed":
      return "border-red-400/30 bg-red-500/10 text-red-300";

    case "delayed":
    case "pending":
      return "border-amber-400/30 bg-amber-500/10 text-amber-300";

    default:
      return "border-violet-300/20 bg-violet-500/10 text-violet-200";
  }
}

export default function EmailActivityPage() {
  const supabase = useMemo(() => createClient(), []);

  const [activity, setActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Please log in again to view email activity.");
      }

      const response = await fetch("/api/email-activity", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load email activity.");
      }

      setActivity(result.activity || []);
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading email activity."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const normalizedStatus = (status: string) =>
    String(status || "").toLowerCase();

  const sentCount = activity.filter(
    (item) => normalizedStatus(item.status) === "sent"
  ).length;

  const failedCount = activity.filter(
    (item) => normalizedStatus(item.status) === "failed"
  ).length;

  const skippedCount = activity.filter(
    (item) => normalizedStatus(item.status) === "skipped"
  ).length;

  const filteredActivity = activity.filter((item) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      item.customer_name.toLowerCase().includes(query) ||
      item.recipient_email.toLowerCase().includes(query) ||
      item.invoice_number.toLowerCase().includes(query) ||
      item.reminder_type.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" ||
      normalizedStatus(item.status) === statusFilter.toLowerCase();

    const matchesType =
      typeFilter === "All" || item.reminder_category === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  function formatDate(value: string | null) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function formatReminderType(value: string) {
    if (value.startsWith("manual_")) return "Manual reminder";

    if (value === "on_due_date") return "Due date reminder";

    if (value.startsWith("before_")) {
      return `${value.replace("before_", "").replace("_days", "")} days before due`;
    }

    if (value.startsWith("after_")) {
      return `${value.replace("after_", "").replace("_days", "")} days overdue`;
    }

    return value.replaceAll("_", " ");
  }

  function statusStyle(status: string) {
    switch (normalizedStatus(status)) {
      case "sent":
        return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
      case "failed":
        return "border-rose-400/25 bg-rose-400/10 text-rose-300";
      case "skipped":
        return "border-amber-400/25 bg-amber-400/10 text-amber-300";
      default:
        return "border-violet-400/25 bg-violet-400/10 text-violet-200";
    }
  }

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px]">
        <header className="mb-10 flex flex-col justify-between gap-7 border-b border-violet-300/15 pb-8 xl:flex-row xl:items-center">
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
            <Link href="/dashboard" className={navClass}>Dashboard</Link>
            <Link href="/invoices" className={navClass}>My Invoices</Link>
            <Link href="/customers" className={navClass}>Clients</Link>
            <Link href="/settings" className={navClass}>Settings</Link>
            <Link href="/settings/email" className={navClass}>Email Management</Link>
            <Link
              href="/email-activity"
              className="rounded-xl border border-violet-400/50 bg-violet-600/30 px-4 py-3 text-sm font-semibold text-white"
            >
              Email Activity
            </Link>
            <Link href="/account" className={navClass}>My Account</Link>
            <Link href="/sponsors" className={navClass}>Sponsors</Link>
          </nav>
        </header>

        <SponsorBar />

        <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">
              Email monitoring
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight">
              Email Activity
            </h1>
            <p className="mt-3 text-violet-100/60">
              Track your manual and automatic payment reminder emails.
            </p>
          </div>

          <button
            onClick={loadActivity}
            disabled={loading}
            className="rounded-xl border border-violet-300/25 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-500/15 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "↻ Refresh activity"}
          </button>
        </section>

        {message && (
          <div className="mb-6 rounded-xl border border-rose-300/20 bg-rose-500/10 px-5 py-4 text-sm text-rose-200">
            {message}
          </div>
        )}

        <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total email records",
              value: activity.length,
              detail: "Latest 300 records",
            },
            {
              label: "Sent",
              value: sentCount,
              detail: "Accepted by Resend",
            },
            {
              label: "Failed",
              value: failedCount,
              detail: "Sending errors recorded",
            },
            {
              label: "Skipped",
              value: skippedCount,
              detail: "Reminders not sent",
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-violet-200/15 bg-gradient-to-br from-violet-500/20 to-[#170d29]/90 p-6 shadow-xl shadow-black/20 backdrop-blur-xl"
            >
              <p className="text-sm text-violet-100/65">{card.label}</p>
              <p className="mt-5 text-4xl font-extrabold text-white">
                {card.value}
              </p>
              <p className="mt-3 text-xs text-violet-100/45">{card.detail}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 shadow-2xl shadow-black/20 backdrop-blur-xl">
          <div className="border-b border-violet-200/10 p-6">
            <h2 className="text-xl font-bold">Email history</h2>
            <p className="mt-1 text-sm text-violet-100/50">
              Search and filter your reminder delivery records.
            </p>
          </div>

          <div className="grid gap-4 border-b border-violet-200/10 p-5 md:grid-cols-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, email or invoice..."
              className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/35 focus:border-violet-400"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
            >
              <option value="All">All statuses</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="skipped">Skipped</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
            >
              <option value="All">All reminder types</option>
              <option value="Manual">Manual reminders</option>
              <option value="Automatic">Automatic reminders</option>
            </select>
          </div>

          {loading ? (
            <div className="p-16 text-center text-violet-100/55">
              Loading email activity...
            </div>
          ) : filteredActivity.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-3xl text-violet-200">
                ✉
              </div>
              <h3 className="text-xl font-bold text-white">
                No email activity found
              </h3>
              <p className="mt-2 text-sm text-violet-100/50">
                Your reminder email records will appear here after sending or processing reminders.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left">
                <thead className="bg-violet-500/[0.09] text-xs uppercase tracking-wider text-violet-100/55">
                  <tr>
                    <th className="px-5 py-5">Customer</th>
                    <th className="px-5 py-5">Invoice</th>
                    <th className="px-5 py-5">Reminder</th>
                    <th className="px-5 py-5">Type</th>
                    <th className="px-5 py-5">Status</th>
                    <th className="px-5 py-5">Date</th>
                    <th className="px-5 py-5">Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredActivity.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-violet-200/10 transition hover:bg-violet-500/[0.06]"
                    >
                      <td className="px-5 py-5">
                        <p className="font-semibold text-white">
                          {item.customer_name}
                        </p>
                        <p className="mt-1 text-xs text-violet-100/45">
                          {item.recipient_email}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <Link
                          href={`/invoices/${item.invoice_id}/details`}
                          className="font-semibold text-violet-200 hover:text-white"
                        >
                          {item.invoice_number}
                        </Link>
                      </td>

                      <td className="px-5 py-5 text-sm text-violet-100/75">
                        {formatReminderType(item.reminder_type)}
                      </td>

                      <td className="px-5 py-5">
                        <span className="rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
                          {item.reminder_category}
                        </span>
                      </td>

                      <td className="px-5 py-5">
  <span
    className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getDeliveryStyle(
      item.delivery_status || item.status
    )}`}
  >
    {getDeliveryLabel(item.delivery_status || item.status)}
  </span>
</td>

                      <td className="px-5 py-5 text-xs text-violet-100/65">
                        {formatDate(item.sent_at || item.created_at)}
                      </td>

                      <td className="max-w-[250px] px-5 py-5 text-xs text-violet-100/55">
                        {item.error_message ? (
                          <span className="text-rose-300">
                            {item.error_message}
                          </span>
                        ) : item.resend_email_id ? (
                          <span>Resend ID: {item.resend_email_id}</span>
                        ) : (
                          "No additional details"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-violet-200/10 px-6 py-4 text-xs text-violet-100/40">
            Showing {filteredActivity.length} of {activity.length} records. The API loads the latest 300 records.
          </div>
        </section>

        <footer className="py-8 text-center text-sm text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
