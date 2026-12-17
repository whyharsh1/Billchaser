"use client";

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

type Filter = "All" | "Overdue" | "Due soon" | "Paid" | "Partially paid";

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

  if (invoice.status?.toLowerCase() === "paid" || (total > 0 && remaining <= 0.000001)) return "Paid";

  const partiallyPaid = paid > 0 && remaining > 0.000001;
  const difference = getDaysUntilDue(invoice.due_date);
  if (difference === null) return partiallyPaid ? "Partially paid" : "Unpaid";
  if (difference < 0) return partiallyPaid ? "Partially paid overdue" : "Overdue";
  if (partiallyPaid && difference <= 3) return "Partially paid due soon";
  if (partiallyPaid) return "Partially paid";
  if (difference <= 3) return "Due soon";
  return "Unpaid";
}

function getDueText(dueDate: string) {
  const difference = getDaysUntilDue(dueDate);
  if (difference === null) return "Date unavailable";
  if (difference < 0) return `${Math.abs(difference)} days overdue`;
  if (difference === 0) return "Due today";
  if (difference === 1) return "Due tomorrow";
  return `Due in ${difference} days`;
}

function formatAmount(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency || "USD"} ${amount.toFixed(2)}`;
  }
}

function getCurrencyTotals(invoices: Invoice[], remainingOnly = false) {
  const totals: Record<string, number> = {};
  invoices.forEach((invoice) => {
    const currency = invoice.currency || "USD";
    const amount = remainingOnly
      ? Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_total || 0))
      : Number(invoice.amount || 0);
    totals[currency] = (totals[currency] || 0) + amount;
  });
  return Object.entries(totals);
}

function formatCurrencyTotals(invoices: Invoice[], remainingOnly = false) {
  const totals = getCurrencyTotals(invoices, remainingOnly);
  if (totals.length === 0) return ["$0.00"];
  return totals.map(([currency, amount]) => formatAmount(amount, currency));
}

function statusClass(status: string) {
  if (status === "Paid") return "bc-app-status is-paid";
  if (status === "Overdue") return "bc-app-status is-overdue";
  if (status === "Due soon") return "bc-app-status is-due";
  if (status.startsWith("Partially paid")) return "bc-app-status is-partial";
  return "bc-app-status is-open";
}

const navigation = [
  { href: "/dashboard", label: "Overview", icon: "◫", active: true },
  { href: "/invoices", label: "Invoices", icon: "▤" },
  { href: "/customers", label: "Customers", icon: "◎" },
  { href: "/email-activity", label: "Email activity", icon: "✉" },
  { href: "/settings/reminders", label: "Reminder rules", icon: "◷" },
  { href: "/settings/payments", label: "Payment integrations", icon: "↗" },
];

export default function Dashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");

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
        .select("id, customer_name, customer_email, invoice_number, amount, currency, issue_date, due_date, status")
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
          console.error("Dashboard payment totals error:", paymentTotalsError);
        } else {
          totals = (paymentRows || []).reduce<Record<string, number>>((acc, payment) => {
            acc[payment.invoice_id] = (acc[payment.invoice_id] || 0) + Number(payment.amount || 0);
            return acc;
          }, {});
        }
      }

      setInvoices(loadedInvoices.map((invoice) => ({
        ...invoice,
        paid_total: totals[invoice.id] || 0,
      })));
      setMessage("");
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

  const paidInvoices = invoices.filter((invoice) => getInvoiceStatus(invoice) === "Paid");
  const outstandingInvoices = invoices.filter((invoice) => getInvoiceStatus(invoice) !== "Paid");
  const overdueInvoices = invoices.filter((invoice) => ["Overdue", "Partially paid overdue"].includes(getInvoiceStatus(invoice)));
  const dueSoonInvoices = invoices.filter((invoice) => ["Due soon", "Partially paid due soon"].includes(getInvoiceStatus(invoice)));
  const recentInvoices = invoices.slice(0, 8);

  const metrics = [
    { label: "Total invoiced", invoices, foot: `${invoices.length} invoices`, accent: "neutral", icon: "↗" },
    { label: "Collected", invoices: paidInvoices, foot: `${paidInvoices.length} paid invoices`, accent: "green", icon: "✓" },
    { label: "Outstanding", invoices: outstandingInvoices, foot: "Awaiting payment", accent: "blue", icon: "◷" },
    { label: "Overdue", invoices: overdueInvoices, foot: `${overdueInvoices.length} need attention`, accent: "rose", icon: "!" },
  ];

  const filteredInvoices = recentInvoices.filter((invoice) => {
    const status = getInvoiceStatus(invoice);
    const matchesFilter =
      filter === "All" ||
      (filter === "Overdue" && ["Overdue", "Partially paid overdue"].includes(status)) ||
      (filter === "Due soon" && ["Due soon", "Partially paid due soon"].includes(status)) ||
      (filter === "Paid" && status === "Paid") ||
      (filter === "Partially paid" && status.startsWith("Partially paid"));
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      invoice.customer_name.toLowerCase().includes(term) ||
      invoice.invoice_number.toLowerCase().includes(term) ||
      (invoice.customer_email || "").toLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  });

  const collectionFocus =
    overdueInvoices.length > 0
      ? `Review ${overdueInvoices.length} overdue invoice${overdueInvoices.length === 1 ? "" : "s"} and confirm whether any customer has already replied.`
      : dueSoonInvoices.length > 0
      ? `${dueSoonInvoices.length} invoice${dueSoonInvoices.length === 1 ? " is" : "s are"} due soon. A friendly reminder can help keep payment on track.`
      : "Your current invoice list has no overdue balances. Keep an eye on upcoming due dates.";

  return (
    <main className="bc-app-shell">
      <aside className="bc-app-sidebar">
        <Link href="/" className="flex items-center gap-2.5 px-2 py-2">
          <span className="bc-app-logo"><BrandMark size="sm" /></span>
          <span className="text-[19px] font-semibold tracking-[-.05em] text-[#111725]">BillChaser<span className="text-[#1b48e8]">.</span></span>
        </Link>
        <div className="bc-app-search mt-7"><span>⌕</span><span>Search workspace</span><kbd>⌘ K</kbd></div>
        <p className="bc-app-nav-label">WORKSPACE</p>
        <nav className="grid gap-1">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={`bc-app-nav-link ${item.active ? "is-active" : ""}`}>
              <span>{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
        <p className="bc-app-nav-label mt-8">PREFERENCES</p>
        <Link href="/settings" className="bc-app-nav-link"><span>⚙</span>Settings</Link>
        <Link href="/account" className="bc-app-nav-link"><span>◉</span>My account</Link>
        <div className="bc-app-sidebar-bottom">
          <div className="bc-sidebar-ai-icon">✧</div>
          <p className="text-xs font-semibold text-[#25355f]">A clearer view of cash flow.</p>
          <p className="mt-1 text-[10px] leading-5 text-[#7d88a7]">Your receivables, reminders and payment activity in one place.</p>
        </div>
      </aside>

      <div className="bc-app-main">
        <header className="bc-app-topbar">
          <div className="text-[11px] text-[#969baa]">Workspace <span className="px-2">/</span><strong className="font-semibold text-[#41485a]">Overview</strong></div>
          <div className="flex items-center gap-2.5">
            <Link href="/settings" className="bc-app-toplink">Workspace settings</Link>
            <span className="bc-app-user">HC</span>
          </div>
        </header>

        <div className="mx-auto max-w-[1450px] px-4 py-7 sm:px-7 lg:px-10 lg:py-9">
          <section className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="bc-app-overline">RECEIVABLES OVERVIEW</p>
              <h1 className="mt-2 text-[34px] font-semibold tracking-[-.055em] text-[#151a28] sm:text-[40px]">Good morning.</h1>
              <p className="mt-2 text-sm text-[#7b8291]">Here is what is happening across your invoices.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => loadInvoices(true)} disabled={loading || refreshing} className="bc-app-secondary-button">{refreshing ? "Refreshing…" : "↻ Refresh"}</button>
              <Link href="/invoices/new" className="bc-app-primary-button">+ Create invoice</Link>
            </div>
          </section>

          {message && <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{message}</div>}

          {loading ? (
            <div className="rounded-xl border border-[#e8ebf2] bg-white p-12 text-center text-sm text-[#7d8493]">Loading your receivables…</div>
          ) : (
            <>
              <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {metrics.map((item) => (
                  <article key={item.label} className="bc-app-metric-card">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-[#7c8494]">{item.label}</p>
                      <span className={`bc-app-metric-icon tone-${item.accent}`}>{item.icon}</span>
                    </div>
                    <div className="mt-4 space-y-1">
                      {formatCurrencyTotals(item.invoices, item.label === "Outstanding" || item.label === "Overdue").map((amount, index) => <p key={index} className="text-[23px] font-semibold tracking-[-.05em] text-[#171c2a]">{amount}</p>)}
                    </div>
                    <p className="mt-3 text-[10px] text-[#9ba1ae]">{item.foot}</p>
                  </article>
                ))}
              </section>

              <section className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_.85fr]">
                <article className="bc-app-focus-card">
                  <div className="flex items-center gap-2"><span className="bc-app-focus-icon">✧</span><p className="text-xs font-semibold text-[#25345d]">Collection focus</p><span className="ml-auto rounded-full bg-white/75 px-2.5 py-1 text-[9px] font-semibold text-[#6d78a0]">Based on invoice status</span></div>
                  <p className="mt-4 max-w-2xl text-[18px] font-semibold leading-snug tracking-[-.03em] text-[#1b2850]">{collectionFocus}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link href="/invoices" className="bc-app-focus-link">Review invoices ↗</Link>
                    <Link href="/email-activity" className="bc-app-focus-outline">View email activity</Link>
                  </div>
                </article>
                <article className="bc-app-capture-card">
                  <div className="flex items-center gap-2"><span className="bc-app-capture-icon">＋</span><p className="text-xs font-semibold text-[#222a3a]">Add a receivable</p></div>
                  <p className="mt-3 text-[11px] leading-5 text-[#7e8594]">Create an invoice manually or prepare to bring an existing invoice into your workspace.</p>
                  <Link href="/invoices/new" className="mt-4 inline-flex text-[11px] font-semibold text-[#3159ca]">Create an invoice →</Link>
                  <p className="mt-2 text-[9px] text-[#a0a5b0]">Email-forwarding capture is planned, not enabled yet.</p>
                </article>
              </section>

              <section className="mt-7 overflow-hidden rounded-xl border border-[#e8ebf1] bg-white shadow-[0_8px_24px_rgba(24,39,82,.035)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#edf0f4] px-5 py-4">
                  <div><h2 className="text-[15px] font-semibold tracking-[-.02em] text-[#202636]">Recent invoices</h2><p className="mt-1 text-[10px] text-[#9096a4]">Your latest receivables and their current status.</p></div>
                  <Link href="/invoices" className="text-[11px] font-semibold text-[#3659c6] hover:text-[#1b48e8]">View all invoices ↗</Link>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f4] px-5 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(["All", "Overdue", "Due soon", "Paid", "Partially paid"] as Filter[]).map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`bc-app-filter ${filter === value ? "is-selected" : ""}`}>{value}</button>)}
                  </div>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search invoices" placeholder="Search customer or invoice…" className="bc-app-table-search" />
                </div>
                {filteredInvoices.length === 0 ? (
                  <div className="px-5 py-12 text-center"><p className="text-sm font-medium text-[#4c5362]">No invoices match this view.</p><p className="mt-1 text-xs text-[#9aa0ad]">Try another filter or search term.</p></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left">
                      <thead className="bg-[#fafbfc] text-[9px] font-semibold uppercase tracking-[.12em] text-[#9aa0ad]">
                        <tr><th className="px-5 py-3">Customer</th><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Balance due</th><th className="px-4 py-3">Due date</th><th className="px-5 py-3">Status</th></tr>
                      </thead>
                      <tbody>
                        {filteredInvoices.map((invoice) => {
                          const status = getInvoiceStatus(invoice);
                          return (
                            <tr key={invoice.id} className="border-t border-[#f0f2f5] transition hover:bg-[#fafbff]">
                              <td className="px-5 py-4"><p className="text-[11px] font-semibold text-[#343b4c]">{invoice.customer_name}</p><p className="mt-1 text-[9px] text-[#9ba1ad]">{invoice.customer_email || "No email provided"}</p></td>
                              <td className="px-4 py-4 text-[10px] font-medium text-[#606879]"><Link href={`/invoices/${invoice.id}`} className="hover:text-[#3159ca]">{invoice.invoice_number}</Link></td>
                              <td className="px-4 py-4 text-[11px] font-semibold text-[#333a4b]">
                                {formatAmount(Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_total || 0)), invoice.currency)}
                                {Number(invoice.paid_total || 0) > 0 && status !== "Paid" ? (
                                  <span className="mt-1 block text-[9px] font-normal text-[#9299a8]">
                                    {formatAmount(Number(invoice.paid_total || 0), invoice.currency)} received
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-4 py-4"><p className="text-[10px] text-[#606879]">{invoice.due_date}</p><p className="mt-1 text-[9px] text-[#9ba1ad]">{getDueText(invoice.due_date)}</p></td>
                              <td className="px-5 py-4"><span className={statusClass(status)}>{status}</span></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              <div className="mt-4 flex flex-wrap justify-between gap-2 text-[10px] text-[#a0a5b0]"><span>Amounts are grouped by currency when your workspace uses multiple currencies.</span><span>{invoices.length} total invoice records</span></div>
            </>
          )}

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#e9ecf2] pt-5 text-[10px] text-[#a1a6b1]"><span>BillChaser · AI Accounts Receivable Assistant</span><span>AI-assisted workflows will be enabled as they are implemented and tested.</span></footer>
        </div>
      </div>
    </main>
  );
}
