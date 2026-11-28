
"use client";

import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

type Invoice = {
  id: string;
  customer_name: string;
  customer_email: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  notes: string | null;
  status: string;
};

function EditInvoiceContent() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    async function loadInvoice() {
      const supabase = createClient();

      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .eq("id", id)
        .eq("user_id", authData.user.id)
        .single();

      if (error || !data) {
        setMessage("Invoice not found or you do not have access to it.");
        setLoading(false);
        return;
      }

      const invoice = data as Invoice;

      setCustomerName(invoice.customer_name || "");
      setCustomerEmail(invoice.customer_email || "");
      setInvoiceNumber(invoice.invoice_number || "");
      setAmount(String(invoice.amount));
      setCurrency(invoice.currency || "USD");
      setIssueDate(invoice.issue_date || "");
      setDueDate(invoice.due_date || "");
      setNotes(invoice.notes || "");

      setLoading(false);
    }

    loadInvoice();
  }, [id, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setMessage("Please enter an amount greater than zero.");
      return;
    }

    if (!issueDate || !dueDate) {
      setMessage("Please enter both issue date and due date.");
      return;
    }

    if (dueDate < issueDate) {
      setMessage("Due date cannot be before the issue date.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setMessage("Please log in again.");
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("invoices")
        .update({
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim() || null,
          invoice_number: invoiceNumber.trim(),
          amount: numericAmount,
          currency,
          issue_date: issueDate,
          due_date: dueDate,
          notes: notes.trim() || null,
        })
        .eq("id", id)
        .eq("user_id", authData.user.id)
        .select("id");

      if (error) {
        setMessage("Could not update invoice: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Invoice was not updated. Please check your access.");
        return;
      }

      router.push("/invoices");
      router.refresh();
    } catch (error) {
      console.error("Invoice update error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <p className="text-slate-600">Loading invoice...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/invoices"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to My Invoices
        </Link>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Edit Invoice
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Update your invoice details below.
          </p>

          {message && (
            <div className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Customer Name
              </label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Customer Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Invoice Number
              </label>
              <input
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Amount
                </label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                  <option value="CAD">CAD</option>
                  <option value="AUD">AUD</option>
                  <option value="JPY">JPY</option>
                  <option value="SGD">SGD</option>
                  <option value="CHF">CHF</option>
                  <option value="AED">AED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Issue Date
                </label>
                <input
                  required
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Due Date
                </label>
                <input
                  required
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Notes
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function EditInvoicePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-8">
          <p className="text-slate-600">Loading edit page...</p>
        </main>
      }
    >
      <EditInvoiceContent />
    </Suspense>
  );
}
