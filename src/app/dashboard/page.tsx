
"use client";

import { useEffect, useState } from "react";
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
  if (invoice.status?.toLowerCase() === "paid") {
    return "Paid";
  }

  const difference = getDaysUntilDue(invoice.due_date);

  if (difference === null) return "Unpaid";
  if (difference < 0) return "Overdue";
  if (difference <= 3) return "Due Soon";

  return "Unpaid";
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
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function getCurrencyTotals(invoices: Invoice[]) {
  const totals: Record<string, number> = {};

  invoices.forEach((invoice) => {
    const currency = invoice.currency || "USD";

    totals[currency] =
      (totals[currency] || 0) + Number(invoice.amount || 0);
  });

  return Object.entries(totals);
}

function getStatusStyle(status: string) {
  switch (status) {
    case "Paid":
      return "bg-emerald-100 text-emerald-700";
    case "Overdue":
      return "bg-red-100 text-red-700";
    case "Due Soon":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default function Dashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadInvoices(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setMessage("");

    try {
      const supabase = createClient();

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

      setInvoices((data || []) as Invoice[]);
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setMessage("Something went wrong while loading your dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadInvoices();
  }, []);

  const paidInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) === "Paid"
  );

  const outstandingInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) !== "Paid"
  );

  const overdueInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) === "Overdue"
  );

  const dueSoonInvoices = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) === "Due Soon"
  );

  const summary = [
    {
      label: "Total Invoiced",
      invoices: invoices,
      color: "text-slate-900",
    },
    {
      label: "Total Collected",
      invoices: paidInvoices,
      color: "text-emerald-600",
    },
    {
      label: "Outstanding",
      invoices: outstandingInvoices,
      color: "text-amber-600",
    },
    {
      label: "Overdue Amount",
      invoices: overdueInvoices,
      color: "text-red-600",
    },
  ];

  const filteredInvoices = invoices.filter((invoice) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch =
      invoice.customer_name.toLowerCase().includes(searchText) ||
      (invoice.customer_email || "").toLowerCase().includes(searchText) ||
      invoice.invoice_number.toLowerCase().includes(searchText);

    const status = getInvoiceStatus(invoice);
    const matchesStatus =
      statusFilter === "All" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <a
              href="/"
              className="text-2xl font-bold text-slate-900"
            >
              Bill<span className="text-emerald-600">Chaser.</span>
            </a>

            <p className="mt-2 text-sm text-slate-500">
              Welcome back! Here is your payment overview.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/invoices"
              className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100"
            >
              My Invoices
            </a>

            <a
              href="/invoices/new"
              className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
            >
              + Create Invoice
            </a>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-slate-900">
            Dashboard
          </h1>

          <button
            onClick={() => loadInvoices(true)}
            disabled={loading || refreshing}
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh Data"}
          </button>
        </div>

        {message && (
          <div className="mb-6 rounded-xl bg-white p-5 text-center text-red-600 shadow-sm">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            Loading your financial overview...
          </div>
        ) : (
          <>
            <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {summary.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border bg-white p-6 shadow-sm"
                >
                  <p className="text-sm text-slate-500">
                    {item.label}
                  </p>

                  <div className={`mt-3 space-y-1 text-xl font-bold ${item.color}`}>
                    {getCurrencyTotals(item.invoices).length === 0 ? (
                      <p>0</p>
                    ) : (
                      getCurrencyTotals(item.invoices).map(
                        ([currency, amount]) => (
                          <p key={currency}>
                            {formatAmount(amount, currency)}
                          </p>
                        )
                      )
                    )}
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    {item.invoices.length} invoice(s)
                  </p>
                </div>
              ))}
            </section>

            <section className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Total Invoices</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {invoices.length}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Paid Invoices</p>
                <p className="mt-2 text-2xl font-bold text-emerald-600">
                  {paidInvoices.length}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Due Soon</p>
                <p className="mt-2 text-2xl font-bold text-amber-600">
                  {dueSoonInvoices.length}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Overdue Invoices</p>
                <p className="mt-2 text-2xl font-bold text-red-600">
                  {overdueInvoices.length}
                </p>
              </div>
            </section>

            <section className="mt-10 rounded-xl border bg-white p-6 shadow-sm">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Your Invoices
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Search and filter your invoices.
                  </p>
                </div>

                <a
                  href="/invoices"
                  className="font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  Manage All Invoices →
                </a>
              </div>

              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or invoice number..."
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
                />

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                >
                  <option value="All">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Due Soon">Due Soon</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>

              {filteredInvoices.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-slate-500">
                    {invoices.length === 0
                      ? "No invoices yet. Create your first invoice to get started."
                      : "No invoices match your search or filter."}
                  </p>

                  {invoices.length === 0 && (
                    <a
                      href="/invoices/new"
                      className="mt-4 inline-block font-semibold text-emerald-600"
                    >
                      Create your first invoice
                    </a>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="border-b bg-slate-50 text-slate-500">
                      <tr>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Invoice</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredInvoices.map((invoice) => {
                        const status = getInvoiceStatus(invoice);

                        return (
                          <tr
                            key={invoice.id}
                            className="border-b last:border-0"
                          >
                            <td className="p-3 font-semibold text-slate-800">
                              {invoice.customer_name}
                              <p className="font-normal text-slate-500">
                                {invoice.customer_email || "No email"}
                              </p>
                            </td>

                            <td className="p-3">
                              {invoice.invoice_number}
                            </td>

                            <td className="p-3 font-semibold">
                              {formatAmount(
                                Number(invoice.amount),
                                invoice.currency
                              )}
                            </td>

                            <td className="p-3">
                              <p>{invoice.due_date}</p>
                              <p className="text-xs text-slate-500">
                                {getDueText(invoice.due_date)}
                              </p>
                            </td>

                            <td className="p-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}
                              >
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

              <p className="mt-4 text-sm text-slate-400">
                Showing {filteredInvoices.length} of {invoices.length} invoices.
              </p>
            </section>
          </>
        )}

        <p className="mt-8 text-center text-sm text-slate-400">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </p>

      </div>
    </main>
  );
}
