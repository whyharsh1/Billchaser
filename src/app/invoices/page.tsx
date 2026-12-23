
"use client";


import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

type Invoice = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_email: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  notes?: string | null;
  status: string;
  paid_total?: number;
};

export default function InvoicesPage() {
  const supabase = useMemo(() => createClient(), []);

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadInvoices = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("Please log in to view your invoices.");
        setInvoices([]);
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        setMessage("Unable to load invoices. Please try again.");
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
          console.error("Could not load invoice payment totals:", paymentTotalsError);
          setMessage("Invoices loaded, but payment totals could not be refreshed. Please refresh the page.");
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
      console.error(error);
      setMessage("Something went wrong while loading invoices.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  function getStatus(invoice: Invoice) {
    const total = Number(invoice.amount || 0);
    const paid = Number(invoice.paid_total || 0);
    const remaining = Math.max(0, total - paid);

    if (invoice.status?.toLowerCase() === "paid" || (total > 0 && remaining <= 0.000001)) {
      return "Paid";
    }

    const partiallyPaid = paid > 0 && remaining > 0.000001;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${invoice.due_date}T00:00:00`);
    const difference = Math.round(
      (dueDate.getTime() - today.getTime()) / 86400000
    );

    if (!Number.isFinite(difference)) return partiallyPaid ? "Partially Paid" : "Unpaid";
    if (difference < 0) return partiallyPaid ? "Partially Paid · Overdue" : "Overdue";
    if (difference <= 3) return partiallyPaid ? "Partially Paid · Due Soon" : "Due Soon";
    return partiallyPaid ? "Partially Paid" : "Unpaid";
  }

  function formatAmount(amount: number, currency: string) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency || "USD",
      }).format(Number(amount));
    } catch {
      return `${currency || "USD"} ${Number(amount).toFixed(2)}`;
    }
  }

  function formatDate(date: string) {
    if (!date) return "—";

    const parsed = new Date(`${date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function getDueText(date: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(`${date}T00:00:00`);
    if (Number.isNaN(due.getTime())) return "Date unavailable";

    const difference = Math.round(
      (due.getTime() - today.getTime()) / 86400000
    );

    if (difference < 0) return `${Math.abs(difference)} days overdue`;
    if (difference === 0) return "Due today";
    if (difference === 1) return "Due tomorrow";

    return `Due in ${difference} days`;
  }

  const filteredInvoices = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return invoices.filter((invoice) => {
      const matchesSearch =
        !search ||
        invoice.invoice_number.toLowerCase().includes(search) ||
        invoice.customer_name.toLowerCase().includes(search) ||
        (invoice.customer_email || "").toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        getStatus(invoice) === statusFilter ||
        (statusFilter === "Overdue" && getStatus(invoice) === "Partially Paid · Overdue") ||
        (statusFilter === "Due Soon" && getStatus(invoice) === "Partially Paid · Due Soon");

      const matchesFromDate =
        !fromDate || invoice.due_date >= fromDate;

      const matchesToDate =
        !toDate || invoice.due_date <= toDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [invoices, searchTerm, statusFilter, fromDate, toDate]);

  const paidCount = invoices.filter(
    (invoice) => getStatus(invoice) === "Paid"
  ).length;

  const dueSoonCount = invoices.filter(
    (invoice) => ["Due Soon", "Partially Paid · Due Soon"].includes(getStatus(invoice))
  ).length;

  const overdueCount = invoices.filter(
    (invoice) => ["Overdue", "Partially Paid · Overdue"].includes(getStatus(invoice))
  ).length;

  const unpaidCount = invoices.filter(
    (invoice) => ["Unpaid", "Partially Paid", "Partially Paid · Overdue", "Partially Paid · Due Soon"].includes(getStatus(invoice))
  ).length;

  const partiallyPaidCount = invoices.filter(
    (invoice) => getStatus(invoice).startsWith("Partially Paid")
  ).length;

  function clearFilters() {
    setSearchTerm("");
    setStatusFilter("All");
    setFromDate("");
    setToDate("");
  }

 
  async function sendReminder(invoice: Invoice) {
    setSendingId(invoice.id);
    setMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch("/api/send-reminder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          invoiceId: invoice.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to send reminder.");
      }

      setMessage(
        `Reminder email accepted by Resend for ${invoice.customer_name}.`
      );
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while sending the reminder."
      );
    } finally {
      setSendingId(null);
    }
  }


  async function markAsPaid(invoice: Invoice) {
    const confirmed = window.confirm(
      `Mark invoice ${invoice.invoice_number} as paid?`
    );

    if (!confirmed) return;

    setUpdatingId(invoice.id);
    setMessage("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setMessage("Please log in again.");
        return;
      }

      const { error } = await supabase
        .from("invoices")
        .update({ status: "Paid" })
        .eq("id", invoice.id)
        .eq("user_id", user.id);

      if (error) {
        setMessage("Unable to update invoice status: " + error.message);
        return;
      }

      setMessage(`Invoice ${invoice.invoice_number} marked as paid.`);
      await loadInvoices();
    } catch (error) {
      console.error(error);
      setMessage("Something went wrong while updating the invoice.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteInvoice(invoice: Invoice) {
    const confirmed = window.confirm(
      `Permanently delete invoice ${invoice.invoice_number}? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(invoice.id);
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("Please log in again.");
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .delete()
        .eq("id", invoice.id)
        .eq("user_id", user.id)
        .select("id");

      if (error) {
        setMessage("Unable to delete invoice: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Invoice was not deleted. Please check your permissions.");
        return;
      }

      setInvoices((current) =>
        current.filter((item) => item.id !== invoice.id)
      );

      setMessage(`Invoice ${invoice.invoice_number} deleted successfully.`);
    } catch (error) {
      console.error(error);
      setMessage("Something went wrong while deleting the invoice.");
    } finally {
      setDeletingId(null);
    }
  }

  function statusStyle(status: string) {
    switch (status) {
      case "Paid":
        return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
      case "Due Soon":
        return "border-amber-400/20 bg-amber-400/10 text-amber-300";
      case "Overdue":
      case "Partially Paid · Overdue":
        return "border-rose-400/20 bg-rose-400/10 text-rose-300";
      case "Partially Paid":
      case "Partially Paid · Due Soon":
        return "border-amber-400/20 bg-amber-400/10 text-amber-300";
      default:
        return "border-violet-400/20 bg-violet-400/10 text-violet-200";
    }
  }

  const summaryCards = [
    {
      label: "Total invoices",
      value: invoices.length,
      detail: "All recorded invoices",
      tone: "total",
      icon: "▤",
      color: "text-white",
      glow: "from-violet-500/25",
    },
    {
      label: "Paid invoices",
      value: paidCount,
      detail: "Payments received",
      tone: "paid",
      icon: "✓",
      color: "text-white",
    },
    {
      label: "Due soon",
      value: dueSoonCount,
      detail: "Due within 3 days",
      tone: "due",
      icon: "◷",
      color: "text-white",
    },
    {
      label: "Partially paid",
      value: partiallyPaidCount,
      detail: "Outstanding balance remains",
      tone: "partial",
      icon: "◒",
      color: "text-white",
    },
    {
      label: "Overdue invoices",
      value: overdueCount,
      detail: "Payment is late",
      tone: "overdue",
      icon: "!",
      color: "text-white",
    },
  ];

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">
      {/* Homepage-style violet background lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px]">
        {/* Header */}
<header className="flex flex-col justify-between gap-7 border-b border-violet-300/15 pb-8 xl:flex-row xl:items-center">
  <Link href="/dashboard" className="flex items-center gap-4">
    <BrandMark size="lg" />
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
    {[
      ["Dashboard", "/dashboard"],
      ["My Invoices", "/invoices"],
      ["Clients", "/customers"],
      ["Settings", "/settings"],
      ["My Account", "/account"],
      ["Pricing", "/pricing"],
    ].map(([label, href]) => (
      <Link
        key={href}
        href={href}
        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
          href === "/invoices"
            ? "border-violet-400/50 bg-violet-600/30 text-white shadow-[0_0_20px_rgba(139,32,245,0.15)]"
            : "border-violet-300/15 bg-white/[0.04] text-violet-100/75 hover:border-violet-300/40 hover:bg-white/[0.09]"
        }`}
      >
        {label}
      </Link>
    ))}
    <Link
      href="/invoices/new"
      className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-950/30 transition hover:brightness-110"
    >
      + Create Invoice
    </Link>
  </nav>
</header>

        <SponsorBar />


        {/* Heading */}
        <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">
              Payment management
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight">
              My Invoices
            </h1>
            <p className="mt-3 text-violet-100/60">
              Manage invoices, track payments and follow up with customers.
            </p>
          </div>

          <button
            onClick={loadInvoices}
            disabled={loading}
            className="rounded-xl border border-violet-300/25 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-500/15 disabled:opacity-50"
          >
            {loading ? "Loading..." : "↻ Refresh data"}
          </button>
        </section>

        {message && (
          <div className="mb-6 rounded-xl border border-violet-300/20 bg-violet-500/10 px-5 py-4 text-sm text-violet-100">
            {message}
          </div>
        )}

        {/* Summary cards */}
        <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              data-kpi={card.tone}
              className={`bc-kpi-card relative overflow-hidden rounded-2xl border border-violet-200/15 bg-gradient-to-br ${card.glow || "from-violet-500/15"} to-[#170d29]/90 p-6 shadow-xl shadow-black/20 backdrop-blur-xl transition hover:-translate-y-1 hover:border-violet-300/35` }
            >
              <div className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-violet-400/15 blur-3xl" />

              <div className="relative flex items-center justify-between">
                <p className="text-sm font-medium text-violet-100/65">
                  {card.label}
                </p>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-xl font-bold text-white">
                  {card.icon}
                </span>
              </div>

              <p className={`relative mt-7 text-4xl font-extrabold ${card.color}`}>
                {card.value}
              </p>

              <p className="relative mt-4 text-xs text-violet-100/45">
                {card.detail}
              </p>
            </div>
          ))}
        </section>

        {/* Additional overview */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-violet-200/15 bg-[#25113e]/65 p-6 backdrop-blur-xl">
            <p className="text-sm text-violet-100/60">Unpaid invoices</p>
            <p className="mt-3 text-3xl font-extrabold text-white">
              {unpaidCount}
            </p>
          </div>

          <div className="rounded-2xl border border-violet-200/15 bg-[#25113e]/65 p-6 backdrop-blur-xl">
            <p className="text-sm text-violet-100/60">Currently displayed</p>
            <p className="mt-3 text-3xl font-extrabold text-white">
              {filteredInvoices.length}
              <span className="ml-2 text-sm font-normal text-violet-100/50">
                of {invoices.length} invoices
              </span>
            </p>
          </div>
        </section>

        {/* Invoice management */}
        <section className="overflow-hidden rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 shadow-2xl shadow-black/20 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-200/10 p-6">
            <div>
              <h2 className="text-xl font-bold">All invoices</h2>
              <p className="mt-1 text-sm text-violet-100/50">
                Search, filter and manage your customer payments.
              </p>
            </div>

            <span className="rounded-full border border-violet-300/20 bg-violet-500/10 px-4 py-2 text-xs font-semibold text-violet-200">
              {filteredInvoices.length} results
            </span>
          </div>

          {/* Search and filters */}
          <div className="grid gap-4 border-b border-violet-200/10 p-5 md:grid-cols-2 xl:grid-cols-4">
            <div className="xl:col-span-2">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-violet-100/55">
                Search invoices
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search customer, email or invoice..."
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none transition placeholder:text-violet-100/35 focus:border-violet-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-violet-100/55">
                Payment status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
              >
                <option value="All">All statuses</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Due Soon">Due Soon</option>
                <option value="Overdue">Overdue</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Partially Paid · Overdue">Partially Paid · Overdue</option>
                <option value="Partially Paid · Due Soon">Partially Paid · Due Soon</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full rounded-xl border border-violet-300/20 px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:bg-violet-500/10"
              >
                Clear filters
              </button>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-violet-100/55">
                Due date from
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-violet-100/55">
                Due date to
              </label>
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
              />
            </div>
          </div>

          {/* Invoice table */}
          {loading ? (
            <div className="p-16 text-center text-violet-100/55">
              Loading your invoices...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-3xl text-violet-200">
                ▤
              </div>

              <h3 className="text-xl font-bold text-white">
                {invoices.length === 0
                  ? "No invoices yet"
                  : "No matching invoices"}
              </h3>

              <p className="mt-2 text-sm text-violet-100/50">
                {invoices.length === 0
                  ? "Create your first invoice to start tracking payments."
                  : "Try changing your search or filters."}
              </p>

              {invoices.length === 0 ? (
                <Link
                  href="/invoices/new"
                  className="mt-6 inline-block rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20"
                >
                  + Create your first invoice
                </Link>
              ) : (
                <button
                  onClick={clearFilters}
                  className="mt-6 rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold text-violet-100 hover:bg-violet-500/10"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left">
                <thead className="bg-violet-500/[0.09] text-xs uppercase tracking-wider text-violet-100/55">
                  <tr>
                    <th className="px-6 py-5">Invoice</th>
                    <th className="px-6 py-5">Customer</th>
                    <th className="px-6 py-5">Balance due</th>
                    <th className="px-6 py-5">Due date</th>
                    <th className="px-6 py-5">Status</th>
                    <th className="px-6 py-5">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredInvoices.map((invoice) => {
                    const status = getStatus(invoice);
                    const busy =
                      sendingId === invoice.id ||
                      updatingId === invoice.id ||
                      deletingId === invoice.id;

                    return (
                      <tr
                        key={invoice.id}
                        className="border-t border-violet-200/10 transition hover:bg-violet-500/[0.06]"
                      >
                        <td className="px-6 py-5">
                          <p className="font-bold text-white">
                            {invoice.invoice_number}
                          </p>
                          <p className="mt-1 text-xs text-violet-100/45">
                            Issued {formatDate(invoice.issue_date)}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-semibold text-white">
                            {invoice.customer_name}
                          </p>
                          <p className="mt-1 text-sm text-violet-100/45">
                            {invoice.customer_email || "No email provided"}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <p className="font-bold text-white">
                            {formatAmount(
                              Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_total || 0)),
                              invoice.currency
                            )}
                          </p>
                          {Number(invoice.paid_total || 0) > 0 && status !== "Paid" ? (
                            <p className="mt-1 text-[10px] text-violet-100/45">
                              {formatAmount(Number(invoice.paid_total || 0), invoice.currency)} received
                            </p>
                          ) : null}
                        </td>

                        <td className="px-6 py-5">
                          <p className="text-sm font-medium text-violet-100/80">
                            {formatDate(invoice.due_date)}
                          </p>
                          <p className="mt-1 text-xs text-violet-100/45">
                            {getDueText(invoice.due_date)}
                          </p>
                        </td>

                        <td className="px-6 py-5">
                          <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${statusStyle(status)}`}>
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={`/invoices/${invoice.id}/details`}
                              className="rounded-lg border border-violet-400/30 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/15"
                            >
                              View
                            </Link>

                            <Link
                              href={`/invoices/${invoice.id}`}
                              className="rounded-lg border border-violet-300/20 px-3 py-2 text-xs font-semibold text-violet-100/75 transition hover:bg-violet-500/10"
                            >
                              Edit
                            </Link>

                            <button
                              onClick={() => sendReminder(invoice)}
                              disabled={busy || status === "Paid"}
                              className="rounded-lg border border-violet-400/30 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {sendingId === invoice.id ? "Sending..." : "Send reminder"}
                            </button>

                            {status !== "Paid" && (
                              <button
                                onClick={() => markAsPaid(invoice)}
                                disabled={busy}
                                className="rounded-lg border border-emerald-400/25 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-40"
                              >
                                {updatingId === invoice.id ? "Updating..." : "Mark paid"}
                              </button>
                            )}

                            <button
                              onClick={() => deleteInvoice(invoice)}
                              disabled={busy}
                              className="rounded-lg border border-rose-400/25 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10 disabled:opacity-40"
                            >
                              {deletingId === invoice.id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-violet-200/10 px-6 py-4 text-xs text-violet-100/40">
            Showing {filteredInvoices.length} of {invoices.length} invoices
          </div>
        </section>

        <footer className="py-8 text-center text-sm text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
