
"use client";


import SponsorBar from "../../components/SponsorBar";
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

const inputClass =
  "w-full rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 py-3 text-sm text-white outline-none transition placeholder:text-violet-200/30 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10";

const labelClass =
  "mb-2 block text-sm font-semibold text-violet-100/80";

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7 flex items-start gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 font-bold text-violet-200">
        {number}
      </div>
      <div>
        <h2 className="text-lg font-bold text-white">{title}</h2>
        <p className="mt-1 text-sm text-violet-100/50">{description}</p>
      </div>
    </div>
  );
}

function EditInvoiceContent() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let active = true;

    async function loadInvoice() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.push("/login");
          return;
        }

        const { data, error } = await supabase
          .from("invoices")
          .select("*")
          .eq("id", id)
          .eq("user_id", user.id)
          .maybeSingle();

        if (!active) return;

        if (error || !data) {
          setMessage("Invoice not found or you do not have access to it.");
          setLoading(false);
          return;
        }

        const invoice = data as Invoice;

        setCustomerName(invoice.customer_name || "");
        setCustomerEmail(invoice.customer_email || "");
        setInvoiceNumber(invoice.invoice_number || "");
        setAmount(String(invoice.amount ?? ""));
        setCurrency(invoice.currency || "USD");
        setIssueDate(invoice.issue_date || "");
        setDueDate(invoice.due_date || "");
        setNotes(invoice.notes || "");
      } catch (error) {
        console.error("Invoice loading error:", error);
        if (active) {
          setMessage("Something went wrong while loading the invoice.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id && id !== "undefined") {
      loadInvoice();
    }

    return () => {
      active = false;
    };
  }, [id, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!customerName.trim()) {
      setMessage("Please enter the customer name.");
      return;
    }

    if (!invoiceNumber.trim()) {
      setMessage("Please enter the invoice number.");
      return;
    }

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

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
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
        .eq("user_id", user.id)
        .select("id");

      if (error) {
        setMessage("Could not update invoice: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Invoice was not updated. Please check your access.");
        return;
      }

      setSuccess(true);
      setMessage("Invoice updated successfully!");

      router.push("/invoices");
      router.refresh();
    } catch (error) {
      console.error("Invoice update error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const cardClass =
    "rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:p-8";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
        <div className="rounded-2xl border border-violet-300/15 bg-[#240b42] px-8 py-6">
          Loading your invoice...
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#17042d] px-4 py-7 text-white sm:px-6 lg:px-10">
      {/* Background glow */}
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-600/20 blur-[150px]" />

      <div className="relative mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-violet-300/15 pb-7">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8b20f5] text-3xl font-black text-white shadow-[0_0_30px_rgba(139,32,245,0.4)]">
              B
            </span>
            <span>
              <span className="block text-2xl font-black tracking-tight text-white">
                BillChaser<span className="text-violet-300">.</span>
              </span>
              <span className="mt-1 block text-xs text-violet-200/55">
                Stop Chasing Payments. Start Getting Paid.
              </span>
            </span>
          </Link>

          <nav className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-white/[0.08]"
            >
              Dashboard
            </Link>
            <Link
              href="/invoices"
              className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-white/[0.08]"
            >
              My Invoices
            </Link>
            <Link
              href="/sponsors"
              className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-white/[0.08]"
            >
              Sponsors
            </Link>
          </nav>
        </header>

        <SponsorBar />

        {/* Back link */}
        <Link
          href="/invoices"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-violet-200/75 transition hover:text-white"
        >
          ← Back to My Invoices
        </Link>

        {/* Hero */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#35105a] via-[#241044] to-[#18072f] p-7 shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-[90px]" />
          <div className="relative max-w-2xl">
            <span className="inline-flex rounded-full border border-violet-300/25 bg-white/[0.07] px-4 py-2 text-xs font-bold tracking-wider text-violet-200">
              INVOICE MANAGEMENT
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Edit Invoice
            </h1>
            <p className="mt-3 text-sm leading-7 text-violet-100/65 sm:text-base">
              Update your invoice information and keep your payment records
              accurate.
            </p>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer details */}
          <section className={cardClass}>
            <SectionHeading
              number="01"
              title="Customer Information"
              description="Update the details of the person or business being billed."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Customer Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Customer Email</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Invoice information */}
          <section className={cardClass}>
            <SectionHeading
              number="02"
              title="Invoice Information"
              description="Update the invoice number, amount and currency."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Invoice Number *</label>
                <input
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="INV-001"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Invoice Amount *</label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className={inputClass}
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="CAD">CAD - Canadian Dollar</option>
                  <option value="AUD">AUD - Australian Dollar</option>
                  <option value="JPY">JPY - Japanese Yen</option>
                  <option value="SGD">SGD - Singapore Dollar</option>
                  <option value="CHF">CHF - Swiss Franc</option>
                  <option value="AED">AED - UAE Dirham</option>
                </select>
              </div>
            </div>
          </section>

          {/* Dates */}
          <section className={cardClass}>
            <SectionHeading
              number="03"
              title="Invoice Dates"
              description="Set when the invoice was issued and when payment is due."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Issue Date *</label>
                <input
                  required
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Due Date *</label>
                <input
                  required
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Notes */}
          <section className={cardClass}>
            <SectionHeading
              number="04"
              title="Additional Notes"
              description="Add or update payment instructions and other invoice details."
            />

            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter additional invoice details..."
              className={inputClass}
            />
          </section>

          {/* Message */}
          {message && (
            <div
              className={`rounded-2xl border p-4 text-sm font-semibold ${
                success
                  ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                  : "border-red-400/25 bg-red-500/10 text-red-300"
              }`}
            >
              {message}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse justify-between gap-4 rounded-3xl border border-violet-300/15 bg-[#240b42]/90 p-5 shadow-xl sm:flex-row sm:items-center sm:p-6">
            <Link
              href="/invoices"
              className="rounded-xl border border-violet-300/20 px-6 py-3 text-center text-sm font-semibold text-violet-100/75 transition hover:bg-white/[0.07]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-8 py-3.5 text-sm font-bold text-white shadow-[0_8px_30px_rgba(139,32,245,0.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving Changes..." : "Save Changes →"}
            </button>
          </div>
        </form>

        <footer className="py-8 text-center text-xs text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}

export default function EditInvoicePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
          Loading edit page...
        </main>
      }
    >
      <EditInvoiceContent />
    </Suspense>
  );
}
