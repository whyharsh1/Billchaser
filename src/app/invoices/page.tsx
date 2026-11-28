
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

type Invoice = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  notes?: string | null;
  status: string;
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const supabase = createClient();

  const loadInvoices = useCallback(async () => {
    setLoading(true);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setMessage("Please log in to view your invoices.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Invoice loading error:", error);
      setMessage("Unable to load invoices. Please try again.");
    } else {
      setInvoices((data || []) as Invoice[]);
      setMessage("");
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  function getStatus(invoice: Invoice) {
    if (invoice.status?.toLowerCase() === "paid") {
      return "Paid";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${invoice.due_date}T00:00:00`);

    const difference =
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);

    if (difference < 0) return "Overdue";
    if (difference <= 3) return "Due Soon";

    return "Unpaid";
  }

  // Apply search and filters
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
        getStatus(invoice) === statusFilter;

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

  function clearFilters() {
    setSearchTerm("");
    setStatusFilter("All");
    setFromDate("");
    setToDate("");
  }

  const paidCount = invoices.filter(
    (invoice) => getStatus(invoice) === "Paid"
  ).length;

  const dueSoonCount = invoices.filter(
    (invoice) => getStatus(invoice) === "Due Soon"
  ).length;

  const overdueCount = invoices.filter(
    (invoice) => getStatus(invoice) === "Overdue"
  ).length;

  async function sendReminder(invoice: Invoice) {
    setSendingId(invoice.id);
    setMessage("");

    try {
      const response = await fetch("/api/send-reminder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerEmail: invoice.customer_email,
          customerName: invoice.customer_name,
          invoiceNumber: invoice.invoice_number,
          amount: invoice.amount,
          currency: invoice.currency,
          dueDate: invoice.due_date,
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
      console.error("Reminder sending error:", error);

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

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      setMessage("Please log in again.");
      setUpdatingId(null);
      return;
    }

    const { error } = await supabase
      .from("invoices")
      .update({ status: "Paid" })
      .eq("id", invoice.id)
      .eq("user_id", authData.user.id);

    if (error) {
      console.error("Update error:", error);
      setMessage("Unable to update invoice status.");
    } else {
      setMessage(`Invoice ${invoice.invoice_number} marked as paid.`);
      await loadInvoices();
    }

    setUpdatingId(null);
  }

  async function deleteInvoice(invoice: Invoice) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete invoice ${invoice.invoice_number}?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(invoice.id);
    setMessage("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Please log in again.");
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .delete()
        .eq("id", invoice.id)
        .eq("user_id", authData.user.id)
        .select("id");

      if (error) {
        console.error("Invoice deletion error:", error);
        setMessage("Unable to delete invoice: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage(
          "Invoice was not deleted. Please check your access permissions."
        );
        return;
      }

      setInvoices((current) =>
        current.filter((item) => item.id !== invoice.id)
      );

      setMessage(`Invoice ${invoice.invoice_number} deleted successfully.`);
    } catch (error) {
      console.error("Delete error:", error);
      setMessage("Something went wrong while deleting the invoice.");
    } finally {
      setDeletingId(null);
    }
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

  function statusStyle(status: string) {
    switch (status) {
      case "Paid":
        return "bg-green-100 text-green-800";
      case "Due Soon":
        return "bg-yellow-100 text-yellow-800";
      case "Overdue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              My Invoices
            </h1>
            <p className="mt-2 text-slate-600">
              View and manage your customer invoices.
            </p>
          </div>

          <Link
            href="/invoices/new"
            className="rounded-lg bg-emerald-600 px-6 py-3 text-center font-semibold text-white hover:bg-emerald-700"
          >
            + Create Invoice
          </Link>
        </div>

        {message && (
          <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-800">
            {message}
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-slate-600">Total Invoices</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {invoices.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-slate-600">Paid</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {paidCount}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-slate-600">Due Soon</p>
            <p className="mt-2 text-3xl font-bold text-orange-500">
              {dueSoonCount}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-slate-600">Overdue</p>
            <p className="mt-2 text-3xl font-bold text-red-600">
              {overdueCount}
            </p>
          </div>
        </div>

        {/* Search and filters */}
        <div className="mb-6 rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Search and Filter Invoices
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">

            {/* Search */}
            <div className="lg:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Invoice number, customer name or email..."
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Status filter */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Filter by Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              >
                <option value="All">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Due Soon">Due Soon</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            {/* Clear filters */}
            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full rounded-lg border border-slate-400 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Clear Filters
              </button>
            </div>

            {/* From date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Due Date From
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            {/* To date */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Due Date To
              </label>
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

          </div>

          <p className="mt-4 text-sm text-slate-500">
            Showing {filteredInvoices.length} of {invoices.length} invoices.
          </p>
        </div>

        {/* Invoice table */}
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          {loading ? (
            <div className="p-10 text-center text-slate-600">
              Loading invoices...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-xl font-semibold text-slate-900">
                {invoices.length === 0
                  ? "No invoices yet"
                  : "No matching invoices"}
              </h2>
              <p className="mt-2 text-slate-600">
                {invoices.length === 0
                  ? "Create your first invoice to get started."
                  : "Try changing your search or filters."}
              </p>

              {invoices.length > 0 && (
                <button
                  onClick={clearFilters}
                  className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] text-left">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-5 py-5">Invoice</th>
                    <th className="px-5 py-5">Customer</th>
                    <th className="px-5 py-5">Amount</th>
                    <th className="px-5 py-5">Due Date</th>
                    <th className="px-5 py-5">Status</th>
                    <th className="px-5 py-5">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredInvoices.map((invoice) => {
                    const status = getStatus(invoice);

                    return (
                      <tr
                        key={invoice.id}
                        className="border-t border-slate-100"
                      >
                        <td className="px-5 py-5 font-semibold text-slate-900">
                          {invoice.invoice_number}
                        </td>

                        <td className="px-5 py-5">
                          <p className="font-medium text-slate-900">
                            {invoice.customer_name}
                          </p>
                          <p className="text-sm text-slate-600">
                            {invoice.customer_email}
                          </p>
                        </td>

                        <td className="px-5 py-5 font-medium text-slate-900">
                          {formatAmount(invoice.amount, invoice.currency)}
                        </td>

                        <td className="px-5 py-5 text-slate-700">
                          {invoice.due_date}
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`rounded-full px-4 py-2 text-sm font-semibold ${statusStyle(status)}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={`/invoices/${invoice.id}/details`}
                              className="rounded-lg border border-emerald-600 px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              View
                            </Link>

                            <Link
                              href={`/invoices/${invoice.id}`}
                              className="rounded-lg border border-slate-400 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </Link>

                            <button
                              onClick={() => deleteInvoice(invoice)}
                              disabled={
                                deletingId === invoice.id ||
                                sendingId === invoice.id ||
                                updatingId === invoice.id
                              }
                              className="rounded-lg border border-red-600 px-4 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === invoice.id
                                ? "Deleting..."
                                : "Delete"}
                            </button>

                            {status === "Paid" ? (
                              <span className="self-center font-medium text-green-700">
                                Payment received
                              </span>
                            ) : (
                              <>
                                <button
                                  onClick={() => sendReminder(invoice)}
                                  disabled={
                                    sendingId === invoice.id ||
                                    deletingId === invoice.id ||
                                    updatingId === invoice.id
                                  }
                                  className="rounded-lg border border-blue-600 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {sendingId === invoice.id
                                    ? "Sending..."
                                    : "Send Reminder"}
                                </button>

                                <button
                                  onClick={() => markAsPaid(invoice)}
                                  disabled={
                                    updatingId === invoice.id ||
                                    deletingId === invoice.id ||
                                    sendingId === invoice.id
                                  }
                                  className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {updatingId === invoice.id
                                    ? "Updating..."
                                    : "Mark as Paid"}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
