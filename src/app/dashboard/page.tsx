
"use client";


import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

type Invoice = {
  id: string;
  customer_name: string;
  customer_email: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  status: string;
  paid_total?: number;
};

function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDaysUntilDue(dueDate: string) {
  const today = getTodayString();
  const due = new Date(`${dueDate}T00:00:00Z`).getTime();
  const current = new Date(`${today}T00:00:00Z`).getTime();

  if (!Number.isFinite(due)) return null;
  return Math.round((due - current) / 86400000);
}

function getInvoiceStatus(invoice: Invoice) {
  const total = Number(invoice.amount || 0);
  const paid = Number(invoice.paid_total || 0);
  const remaining = Math.max(0, total - paid);

  if (
    invoice.status?.toLowerCase() === "paid" ||
    (total > 0 && remaining <= 0.000001)
  ) return "Paid";

  const partiallyPaid = paid > 0 && remaining > 0.000001;
  const difference = getDaysUntilDue(invoice.due_date);

  if (difference === null) return partiallyPaid ? "Partially Paid" : "Unpaid";
  if (difference < 0) return partiallyPaid ? "Partially Paid · Overdue" : "Overdue";
  if (difference <= 3) return partiallyPaid ? "Partially Paid · Due Soon" : "Due Soon";

  return partiallyPaid ? "Partially Paid" : "Unpaid";
}

function getDueText(dueDate: string) {
  const difference = getDaysUntilDue(dueDate);

  if (difference === null) return "Date unavailable";
  if (difference < 0) return `Overdue by ${Math.abs(difference)} days`;
  if (difference === 0) return "Due today";
  if (difference === 1) return "Due tomorrow";

  return `Due in ${difference} days`;
}

function formatAmount(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${currency || "USD"} ${amount.toFixed(2)}`;
  }
}

function getCurrencyTotals(
  invoices: Invoice[],
  mode: "invoiced" | "collected" | "remaining" = "invoiced"
) {
  const totals: Record<string, number> = {};

  invoices.forEach((invoice) => {
    const currency = invoice.currency || "USD";
    const total = Number(invoice.amount || 0);
    const paid = Math.min(total, Number(invoice.paid_total || 0));
    const amount =
      mode === "remaining"
        ? Math.max(0, total - paid)
        : mode === "collected"
          ? paid
          : total;
    totals[currency] = (totals[currency] || 0) + amount;
  });

  return Object.entries(totals);
}

function formatCurrencyTotals(
  invoices: Invoice[],
  mode: "invoiced" | "collected" | "remaining" = "invoiced"
) {
  const totals = getCurrencyTotals(invoices, mode);

  if (totals.length === 0) return ["0"];

  return totals.map(([currency, amount]) =>
    formatAmount(amount, currency)
  );
}

function getStatusStyle(status: string) {
  switch (status) {
    case "Paid":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "Overdue":
    case "Partially Paid · Overdue":
      return "border-rose-400/20 bg-rose-400/10 text-rose-300";
    case "Partially Paid":
    case "Partially Paid · Due Soon":
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    case "Due Soon":
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    default:
      return "border-violet-400/20 bg-violet-400/10 text-violet-200";
  }
}

export default function Dashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  const loadInvoices = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setMessage("Please log in to view your dashboard.");
        setInvoices([]);
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .select(
          "id, customer_name, customer_email, invoice_number, amount, currency, issue_date, due_date, status"
        )
        .eq("user_id", user.id)
        .order("issue_date", { ascending: false });

      if (error) {
        setMessage("Could not load dashboard: " + error.message);
        return;
      }

      const loadedInvoices = (data || []) as Invoice[];
      const invoiceIds = loadedInvoices.map((invoice) => invoice.id);
      let totals: Record<string, number> = {};

      if (invoiceIds.length > 0) {
        const { data: paymentRows, error: paymentTotalsError } = await supabase
          .from("payments")
          .select("invoice_id, amount")
          .eq("user_id", user.id)
          .in("invoice_id", invoiceIds);

        if (paymentTotalsError) {
          console.error("Could not load dashboard payment totals:", paymentTotalsError);
          setMessage("Invoices loaded, but payment totals could not be refreshed. Please refresh the dashboard.");
        } else {
          totals = (paymentRows || []).reduce<Record<string, number>>((acc, payment) => {
            acc[payment.invoice_id] = (acc[payment.invoice_id] || 0) + Number(payment.amount || 0);
            return acc;
          }, {});
          setMessage("");
        }
      } else {
        setMessage("");
      }

      setInvoices(loadedInvoices.map((invoice) => ({
        ...invoice,
        paid_total: totals[invoice.id] || 0,
      })));
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setMessage("Something went wrong while loading your dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const paidInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) === "Paid"
  );

  const outstandingInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) !== "Paid"
  );

  const overdueInvoices = invoices.filter(
    (invoice) => ["Overdue", "Partially Paid · Overdue"].includes(getInvoiceStatus(invoice))
  );

  const dueSoonInvoices = invoices.filter(
    (invoice) => ["Due Soon", "Partially Paid · Due Soon"].includes(getInvoiceStatus(invoice))
  );

  const summary = [
    {
      label: "Total invoiced",
      invoices,
      color: "text-white",
      icon: "↗",
    },
    {
      label: "Total collected",
      // Include partial instalments as cash collected, not only fully paid invoices.
      invoices,
      color: "text-white",
      icon: "✓",
    },
    {
      label: "Outstanding",
      invoices: outstandingInvoices,
      color: "text-white",
      icon: "◷",
    },
    {
      label: "Overdue amount",
      invoices: overdueInvoices,
      color: "text-white",
      icon: "!",
    },
  ];

  const recentInvoices = invoices.slice(0, 5);

  const countCards = [
    {
      label: "Total invoices",
      value: invoices.length,
      tone: "total",
      color: "text-white",
    },
    {
      label: "Paid invoices",
      value: paidInvoices.length,
      tone: "paid",
      color: "text-emerald-300",
    },
    {
      label: "Due soon",
      value: dueSoonInvoices.length,
      tone: "due",
      color: "text-amber-300",
    },
    {
      label: "Overdue invoices",
      value: overdueInvoices.length,
      tone: "overdue",
      color: "text-rose-300",
    },
    {
      label: "Partially paid",
      value: invoices.filter((invoice) => getInvoiceStatus(invoice).startsWith("Partially Paid")).length,
      tone: "partial",
      color: "text-amber-300",
    },
  ];

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">

      {/* Homepage-matching purple lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px]">

        {/* Header and consistent brand logo */}
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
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
            <Link href="/dashboard" className={`${navClass} border-violet-400/40 bg-violet-500/20 text-white`}>
              Dashboard
            </Link>
            <Link href="/invoices" className={navClass}>
              My Invoices
            </Link>
            <Link href="/customers" className={navClass}>
              Clients
            </Link>
            <Link href="/settings" className={navClass}>
              Settings
            </Link>
            <Link href="/settings/email" className={navClass}>
  Email Management
</Link>
            <Link href="/reminder-history" className={navClass}>
              Email Reminder History
            </Link>
            <Link href="/account" className={navClass}>
              My Account
            </Link>
            <Link href="/pricing" className={navClass}>
              Pricing
            </Link>
            <Link
              href="/invoices/new"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
            >
              + Create Invoice
            </Link>
          </nav>
        </header>

        <SponsorBar />

        {/* Page heading */}
        <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">
              Workspace overview
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight">
              Dashboard
            </h1>
            <p className="mt-3 text-violet-100/60">
              Here's what's happening with your payments.
            </p>
          </div>

          <button
            onClick={() => loadInvoices(true)}
            disabled={loading || refreshing}
            className="rounded-xl border border-violet-300/25 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-500/15 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh data"}
          </button>
        </section>

        {message && (
          <div className="mb-6 rounded-xl border border-rose-400/20 bg-rose-500/10 px-5 py-4 text-sm text-rose-200">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-violet-300/20 bg-violet-950/40 p-12 text-center text-violet-100/65 backdrop-blur-xl">
            Loading your financial overview...
          </div>
        ) : (
          <>
            {/* Financial summary */}
            <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {summary.map((item) => (
                <div
                  key={item.label}
                  className={`relative overflow-hidden rounded-2xl border border-violet-200/15 bg-gradient-to-br ${item} to-[#170d29]/90 p-6 shadow-xl shadow-black/20 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-violet-300/35`}
                >
                  <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-violet-400/15 blur-3xl" />

                  <div className="relative flex items-center justify-between">
                    <p className="text-sm font-medium text-violet-100/65">
                      {item.label}
                    </p>
                    <span className={`flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-xl font-bold ${item.color}`}>
                      {item.icon}
                    </span>
                  </div>

                  <div className={`relative mt-7 space-y-2 text-2xl font-extrabold ${item.color}`}>
                    {formatCurrencyTotals(
                      item.invoices,
                      item.label === "Total collected"
                        ? "collected"
                        : item.label === "Outstanding" || item.label === "Overdue amount"
                          ? "remaining"
                          : "invoiced"
                    ).map((amount, index) => (
                      <p key={index}>{amount}</p>
                    ))}
                  </div>

                  <p className="relative mt-5 text-xs text-violet-100/45">
                    {item.invoices.length} invoice(s)
                  </p>
                </div>
              ))}
            </section>

            {/* Invoice count cards */}
            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {countCards.map((item) => (
                <div
                  key={item.label}
                  data-kpi={item.tone}
                  className="bc-kpi-card rounded-2xl border border-violet-200/15 bg-[#25113e]/65 p-6 shadow-lg shadow-black/10 backdrop-blur-xl transition hover:border-violet-300/30"
                >
                  <p className="text-sm text-violet-100/60">
                    {item.label}
                  </p>
                  <p className={`mt-3 text-3xl font-extrabold ${item.color}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Recent invoices */}
            <section className="mt-10 overflow-hidden rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 shadow-2xl shadow-black/20 backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-200/10 p-6">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    Recent invoices
                  </h2>
                  <p className="mt-1 text-sm text-violet-100/50">
                    Your latest customer invoices and payment status.
                  </p>
                </div>

                <Link
                  href="/invoices"
                  className="text-sm font-semibold text-violet-300 transition hover:text-white"
                >
                  View all invoices →
                </Link>
              </div>

              {recentInvoices.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="text-violet-100/55">
                    No invoices yet.
                  </p>
                  <Link
                    href="/invoices/new"
                    className="mt-5 inline-block rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20"
                  >
                    Create your first invoice
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-violet-500/[0.09] text-xs uppercase tracking-wider text-violet-100/55">
                      <tr>
                        <th className="p-5">Customer</th>
                        <th className="p-5">Invoice</th>
                        <th className="p-5">Balance due</th>
                        <th className="p-5">Due date</th>
                        <th className="p-5">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentInvoices.map((invoice) => {
                        const status = getInvoiceStatus(invoice);

                        return (
                          <tr
                            key={invoice.id}
                            className="border-t border-violet-200/10 transition hover:bg-violet-500/[0.06]"
                          >
                            <td className="p-5">
                              <p className="font-semibold text-white">
                                {invoice.customer_name}
                              </p>
                              <p className="mt-1 text-xs text-violet-100/45">
                                {invoice.customer_email || "No email"}
                              </p>
                            </td>

                            <td className="p-5 text-violet-100/80">
                              {invoice.invoice_number}
                            </td>

                            <td className="p-5">
                              <p className="font-bold text-white">
                                {formatAmount(
                                  Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_total || 0)),
                                  invoice.currency
                                )}
                              </p>
                              {Number(invoice.paid_total || 0) > 0 && status !== "Paid" ? (
                                <p className="mt-1 text-xs text-violet-100/45">
                                  {formatAmount(Number(invoice.paid_total || 0), invoice.currency)} received
                                </p>
                              ) : null}
                            </td>

                            <td className="p-5">
                              <p className="text-violet-100/80">
                                {invoice.due_date}
                              </p>
                              <p className="mt-1 text-xs text-violet-100/40">
                                {getDueText(invoice.due_date)}
                              </p>
                            </td>

                            <td className="p-5">
                              <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(status)}`}>
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <footer className="py-9 text-center text-sm text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
