
"use client";


import SponsorBar from "../../../components/SponsorBar";
import BrandMark from "../../../components/BrandMark";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "../../../lib/supabase";

type Invoice = {
  id: string;
  user_id: string;
  issuer_name: string | null;
  issuer_email: string | null;
  issuer_phone: string | null;
  issuer_address: string | null;
  issuer_website: string | null;
  issuer_tax_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  customer_tax_id: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  notes: string | null;
  status: string;
  source_pdf_path?: string | null;
};

type Payment = {
  id: string;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method: string;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

type ReminderLog = {
  id: string;
  invoice_id: string;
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

const card =
  "rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-6 shadow-xl sm:p-8";

function todayLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(date: string | null) {
  if (!date) return "—";
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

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

function Detail({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  if (!value) return null;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-violet-200/40">
        {label}
      </p>
      <p className="mt-2 break-words text-sm leading-6 text-violet-50/90">
        {value}
      </p>
    </div>
  );
}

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

export default function InvoiceDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="bc-workspace flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
          Loading invoice details...
        </main>
      }
    >
      <InvoiceDetailsContent />
    </Suspense>
  );
}

function InvoiceDetailsContent() {
  const params = useParams<{ id: string }>();
  const invoiceId = params.id;

  const supabase = useMemo(() => createClient(), []);

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayLocal());
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [reference, setReference] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [originalPdfUrl, setOriginalPdfUrl] = useState<string | null>(null);
  const [creatingPaymentLink, setCreatingPaymentLink] = useState(false);
  const [paymentLinkUrl, setPaymentLinkUrl] = useState("");
  const [paymentLinkError, setPaymentLinkError] = useState("");
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [reminderLogsLoading, setReminderLogsLoading] = useState(true);
  const [reminderLogsError, setReminderLogsError] = useState("");

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) {
      setError("Invalid invoice URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in to view this invoice.");

      const { data: invoiceData, error: invoiceError } = await supabase
        .from("invoices")
        .select("*")
        .eq("id", invoiceId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (invoiceError) throw invoiceError;
      if (!invoiceData) {
        throw new Error("Invoice not found or access denied.");
      }

      setInvoice(invoiceData as Invoice);

      if (invoiceData.source_pdf_path) {
        const { data: pdfData, error: pdfError } = await supabase.storage
          .from("invoice-pdfs")
          .createSignedUrl(invoiceData.source_pdf_path, 5 * 60);

        if (pdfError) {
          console.error("Could not create invoice PDF link:", pdfError);
          setOriginalPdfUrl(null);
        } else {
          setOriginalPdfUrl(pdfData.signedUrl);
        }
      } else {
        setOriginalPdfUrl(null);
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("payments")
        .select(
          "id, amount, currency, payment_date, payment_method, reference, notes, created_at"
        )
        .eq("invoice_id", invoiceId)
        .eq("user_id", user.id)
        .order("payment_date", { ascending: false });

      if (paymentError) {
        console.error("Payment history loading error:", paymentError);
        setPayments([]);
        setError(
          `Invoice loaded, but payment history could not be loaded: ${paymentError.message}`
        );
      } else {
        setPayments((paymentData || []) as Payment[]);
      }
    } catch (err) {
      console.error("Invoice loading error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load invoice details."
      );
      setInvoice(null);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, [invoiceId, supabase]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const loadReminderLogs = useCallback(async () => {
    if (!invoiceId) return;

    setReminderLogsLoading(true);
    setReminderLogsError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!session?.access_token) throw new Error("Please log in again.");

      const response = await fetch(
        `/api/reminder-history?invoiceId=${encodeURIComponent(invoiceId)}`,
        {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load reminder history.");
      }

      setReminderLogs(Array.isArray(result.history) ? result.history : []);
    } catch (err) {
      setReminderLogsError(
        err instanceof Error ? err.message : "Unable to load reminder history."
      );
      setReminderLogs([]);
    } finally {
      setReminderLogsLoading(false);
    }
  }, [invoiceId, supabase]);

  useEffect(() => {
    void loadReminderLogs();
  }, [loadReminderLogs]);

  const totalAmount = Number(invoice?.amount || 0);

  const totalPaid = payments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const remaining = Math.max(0, totalAmount - totalPaid);
  const isPaid = totalAmount > 0 && remaining <= 0.000001;
  const isPartiallyPaid = totalPaid > 0 && !isPaid;

  const isOverdue =
    !!invoice &&
    !isPaid &&
    new Date(`${invoice.due_date}T00:00:00`) <
      new Date(`${todayLocal()}T00:00:00`);

  const status = isPaid
    ? "Paid"
    : isOverdue
      ? isPartiallyPaid
        ? "Partially Paid · Overdue"
        : "Overdue"
      : isPartiallyPaid
        ? "Partially Paid"
        : "Unpaid";

  const statusStyle = isPaid
    ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
    : isOverdue
      ? "border-red-400/25 bg-red-400/10 text-red-300"
      : isPartiallyPaid
        ? "border-amber-400/25 bg-amber-400/10 text-amber-300"
        : "border-violet-400/25 bg-violet-400/10 text-violet-200";

  async function createRazorpayPaymentLink() {
    setCreatingPaymentLink(true);
    setPaymentLinkError("");
    setPaymentLinkUrl("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please log in again.");

      const response = await fetch("/api/payment-gateway/payment-link", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ invoiceId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create payment link.");
      if (!result.paymentUrl) throw new Error("Razorpay did not return a payment link.");

      setPaymentLinkUrl(result.paymentUrl);
      setMessage("Razorpay payment link created. You can send it to your customer.");
    } catch (error) {
      setPaymentLinkError(
        error instanceof Error ? error.message : "Unable to create payment link."
      );
    } finally {
      setCreatingPaymentLink(false);
    }
  }

  async function recordPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!invoice) {
      setError("Invoice details are not loaded.");
      return;
    }

    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (amount > remaining + 0.000001) {
      setError("Payment cannot exceed the remaining balance.");
      return;
    }

    if (!paymentDate) {
      setError("Please select a payment date.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      const { data: paymentId, error: rpcError } = await supabase.rpc(
        "record_invoice_payment",
        {
          p_invoice_id: invoiceId,
          p_amount: amount,
          p_payment_date: paymentDate,
          p_payment_method: paymentMethod,
          p_reference: reference.trim() || null,
          p_notes: paymentNotes.trim() || null,
        }
      );

      if (rpcError) {
        throw new Error(
          `${rpcError.message}${rpcError.details ? ` — ${rpcError.details}` : ""}${rpcError.hint ? ` — ${rpcError.hint}` : ""} (Code: ${rpcError.code || "unknown"})`
        );
      }

      if (!paymentId) {
        throw new Error("The database did not confirm the payment.");
      }

      setPaymentAmount("");
      setReference("");
      setPaymentNotes("");
      setPaymentDate(todayLocal());

      setMessage("Payment recorded successfully!");

      await loadInvoice();
    } catch (err) {
      console.error("Record payment error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to record payment."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="bc-workspace flex min-h-screen items-center justify-center bg-[#17042d] text-violet-200">
        Loading invoice details...
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="bc-workspace flex min-h-screen items-center justify-center bg-[#17042d] px-4 text-white">
        <div className="max-w-md rounded-3xl border border-violet-300/15 bg-[#240b42] p-8 text-center">
          <h1 className="text-2xl font-bold">Invoice unavailable</h1>
          <p className="mt-3 text-sm text-violet-200/60">
            {error || "We could not find this invoice."}
          </p>
          <Link
            href="/invoices"
            className="mt-6 inline-block rounded-xl bg-violet-600 px-6 py-3 font-bold"
          >
            Back to Invoices
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bc-workspace relative min-h-screen overflow-hidden bg-[#17042d] px-4 py-7 text-white sm:px-6 lg:px-10">
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />

      <div className="relative mx-auto max-w-6xl">
        <header className="no-print flex flex-wrap items-center justify-between gap-5 border-b border-violet-300/15 pb-7">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark size="md" />
            <span className="text-2xl font-black text-white">
              BillChaser<span className="text-violet-300">.</span>
            </span>
          </Link>

          <nav className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              Dashboard
            </Link>
            <Link
              href="/invoices"
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              My Invoices
            </Link>
            <Link
              href="/reminder-history"
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              Email Reminder History
            </Link>
            <Link
              href="/pricing"
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              Pricing
            </Link>
          </nav>
        </header>

        <SponsorBar />

        <div className="no-print mb-6 flex flex-wrap justify-between gap-3">
          <Link
            href="/invoices"
            className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-5 py-3 text-sm font-semibold"
          >
            ← Back to Invoices
          </Link>

          <div className="flex flex-wrap gap-3">
            <a
              href="#email-reminder-history"
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              Email History
            </a>
            <Link
              href={`/invoices/${invoice.id}`}
              className="rounded-xl border border-violet-300/20 px-5 py-3 text-sm font-semibold"
            >
              Edit Invoice
            </Link>
            <button
              onClick={() => window.print()}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 text-sm font-bold"
            >
              Download / Print PDF ↓
            </button>
          </div>
        </div>

        <div id="invoice-document" className="space-y-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-300/20 bg-gradient-to-r from-[#35105a] to-[#1b0833] p-5">
            <div className="flex items-center gap-3">
              <BrandMark size="md" />
              <div>
                <p className="text-2xl font-black text-white">
                  BillChaser<span className="text-violet-300">.</span>
                </p>
                <p className="text-xs text-violet-200/70">
                  Stop Chasing Payments. Start Getting Paid.
                </p>
              </div>
            </div>
            <span className="hidden text-xs font-bold tracking-widest text-violet-200/60 sm:block">
              POWERED BY BILLCHASER
            </span>
          </div>

          <section className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#35105a] via-[#241044] to-[#18072f] p-7 sm:p-10">
            <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex rounded-full border border-violet-300/25 bg-white/[0.07] px-4 py-2 text-xs font-bold text-violet-200">
                  INVOICE DETAILS
                </span>
                <p className="mt-5 text-sm font-semibold uppercase tracking-widest text-violet-200/60">
                  Invoice Number
                </p>
                <h1 className="mt-2 break-all text-3xl font-extrabold text-white sm:text-4xl">
                  {invoice.invoice_number}
                </h1>
                <p className="mt-3 text-sm text-violet-100/55">
                  Issued {formatDate(invoice.issue_date)}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-violet-200/50">
                  Payment Status
                </p>
                <span className={`inline-flex rounded-full border px-5 py-2.5 text-sm font-bold ${statusStyle}`}>
                  {status}
                </span>
                <p className="mt-4 text-xs text-violet-100/50">
                  Due {formatDate(invoice.due_date)}
                </p>
              </div>
            </div>
          </section>

          <section className={card}>
            <SectionHeading
              number="01"
              title="Business & Customer"
              description="The parties associated with this invoice."
            />
            <div className="grid gap-8 md:grid-cols-2">
              <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/70 p-5">
                <p className="mb-5 text-xs font-bold uppercase tracking-widest text-violet-300">
                  From
                </p>
                <h3 className="mb-5 text-xl font-bold">
                  {invoice.issuer_name || "Business name not provided"}
                </h3>
                <div className="space-y-4">
                  <Detail label="Email" value={invoice.issuer_email} />
                  <Detail label="Phone" value={invoice.issuer_phone} />
                  <Detail label="Address" value={invoice.issuer_address} />
                  <Detail label="Website" value={invoice.issuer_website} />
                  <Detail label="Tax ID" value={invoice.issuer_tax_id} />
                </div>
              </div>

              <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/70 p-5">
                <p className="mb-5 text-xs font-bold uppercase tracking-widest text-fuchsia-300">
                  Bill To
                </p>
                <h3 className="mb-5 text-xl font-bold">
                  {invoice.customer_name}
                </h3>
                <div className="space-y-4">
                  <Detail label="Email" value={invoice.customer_email} />
                  <Detail label="Phone" value={invoice.customer_phone} />
                  <Detail label="Address" value={invoice.customer_address} />
                  <Detail label="Tax ID" value={invoice.customer_tax_id} />
                </div>
              </div>
            </div>
          </section>

          {originalPdfUrl ? (
            <section className={card}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-white">Original invoice PDF</p>
                  <p className="mt-1 text-xs text-violet-100/50">Private file stored in your workspace.</p>
                </div>
                <a
                  href={originalPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-violet-300/25 bg-violet-500/15 px-4 py-2.5 text-sm font-semibold text-violet-100 hover:bg-violet-500/25"
                >
                  View original PDF ↗
                </a>
              </div>
            </section>
          ) : null}

          <section className={card}>
            <SectionHeading
              number="02"
              title="Invoice Timeline"
              description="Invoice issue date and payment deadline."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/70 p-5">
                <p className="text-xs font-bold uppercase text-violet-200/45">
                  Invoice Date
                </p>
                <p className="mt-3 text-xl font-bold">
                  {formatDate(invoice.issue_date)}
                </p>
              </div>
              <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/70 p-5">
                <p className="text-xs font-bold uppercase text-violet-200/45">
                  Payment Due Date
                </p>
                <p className="mt-3 text-xl font-bold">
                  {formatDate(invoice.due_date)}
                </p>
              </div>
            </div>
          </section>

          <section className={card}>
            <SectionHeading
              number="03"
              title="Payment Summary"
              description="Invoice amount, payments received and outstanding balance."
            />
            {!isPaid ? (
              <div className="mb-6 rounded-2xl border border-violet-300/15 bg-[#1b0833]/70 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-white">Customer payment link</p>
                    <p className="mt-1 text-xs leading-5 text-violet-100/50">
                      Create a Razorpay link that accepts partial payments. Captured payments update this invoice automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void createRazorpayPaymentLink()}
                    disabled={creatingPaymentLink}
                    className="rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60"
                  >
                    {creatingPaymentLink ? "Creating link…" : "Create Razorpay link"}
                  </button>
                </div>
                {paymentLinkUrl ? (
                  <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-3">
                    <p className="break-all text-xs text-emerald-200">{paymentLinkUrl}</p>
                    <a
                      href={paymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-xs font-bold text-emerald-100 underline underline-offset-4"
                    >
                      Open payment link ↗
                    </a>
                  </div>
                ) : null}
                {paymentLinkError ? (
                  <div className="mt-3 text-xs text-rose-300">
                    {paymentLinkError}{" "}
                    <Link href="/settings/payments" className="font-bold underline underline-offset-4">
                      Connect Razorpay
                    </Link>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/70 p-5">
                <p className="text-xs font-bold uppercase text-violet-200/45">
                  Invoice Amount
                </p>
                <p className="mt-3 break-all text-xl font-bold">
                  {formatAmount(totalAmount, invoice.currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-5">
                <p className="text-xs font-bold uppercase text-emerald-200/60">
                  Amount Paid
                </p>
                <p className="mt-3 break-all text-xl font-bold text-emerald-300">
                  {formatAmount(totalPaid, invoice.currency)}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
                <p className="text-xs font-bold uppercase text-amber-200/60">
                  Remaining Balance
                </p>
                <p className="mt-3 break-all text-xl font-bold text-amber-300">
                  {formatAmount(remaining, invoice.currency)}
                </p>
              </div>
            </div>

            <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                style={{
                  width: `${
                    totalAmount > 0
                      ? Math.min(100, (totalPaid / totalAmount) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="mt-2 text-right text-xs text-violet-200/50">
              {totalAmount > 0
                ? `${Math.min(100, (totalPaid / totalAmount) * 100).toFixed(1)}% paid`
                : "0% paid"}
            </p>
          </section>

          <section className={card}>
            <SectionHeading
              number="04"
              title="Payment History"
              description="All payments recorded against this invoice."
            />

            {payments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-300/20 bg-[#1b0833]/50 p-8 text-center">
                <p className="font-semibold text-white">
                  No payments recorded yet
                </p>
                <p className="mt-2 text-sm text-violet-100/45">
                  Payments will appear here after they are recorded.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="text-xs uppercase text-violet-200/45">
                    <tr>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Method</th>
                      <th className="py-3 pr-4">Reference</th>
                      <th className="py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="border-t border-violet-300/10"
                      >
                        <td className="py-4 pr-4 text-violet-100/75">
                          {formatDate(payment.payment_date)}
                        </td>
                        <td className="py-4 pr-4 text-violet-100/75">
                          {payment.payment_method}
                        </td>
                        <td className="py-4 pr-4 text-violet-100/55">
                          {payment.reference || "—"}
                        </td>
                        <td className="py-4 text-right font-bold text-emerald-300">
                          {formatAmount(
                            Number(payment.amount),
                            payment.currency || invoice.currency
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {payments.map((payment) =>
                  payment.notes ? (
                    <p
                      key={`${payment.id}-notes`}
                      className="mt-3 text-xs text-violet-100/45"
                    >
                      {formatDate(payment.payment_date)} — {payment.notes}
                    </p>
                  ) : null
                )}
              </div>
            )}
          </section>

          {invoice.notes && (
            <section className={card}>
              <SectionHeading
                number="05"
                title="Additional Notes"
                description="Payment instructions and other invoice information."
              />
              <p className="whitespace-pre-line text-sm leading-7 text-violet-100/75">
                {invoice.notes}
              </p>
            </section>
          )}

          <section className="rounded-3xl border border-violet-300/15 bg-[#240b42]/80 p-7 text-center">
            <p className="text-lg font-bold text-white">
              Thank you for your business!
            </p>
            <p className="mt-2 text-sm text-violet-100/45">
              Invoice generated using BillChaser.
            </p>
          </section>
        </div>

        <section id="email-reminder-history" className={`${card} no-print mt-7 scroll-mt-8`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <SectionHeading
              number="05"
              title="Email Reminder History"
              description="See when reminders were sent and which customer received them."
            />
            <div className="flex flex-wrap gap-2">
              <Link
                href="/reminder-history"
                className="rounded-xl border border-violet-300/20 px-4 py-2.5 text-xs font-semibold text-violet-100 hover:bg-white/[0.05]"
              >
                All reminder history
              </Link>
              <button
                type="button"
                onClick={() => void loadReminderLogs()}
                disabled={reminderLogsLoading}
                className="rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                {reminderLogsLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          {reminderLogsError ? (
            <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-200">
              {reminderLogsError}
            </div>
          ) : null}

          {reminderLogsLoading ? (
            <div className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/60 p-6 text-sm text-violet-100/55">
              Loading reminder history...
            </div>
          ) : reminderLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-300/20 bg-[#1b0833]/50 p-7 text-center">
              <p className="font-semibold text-white">No reminder emails recorded yet</p>
              <p className="mt-2 text-sm text-violet-100/45">
                Manual and scheduled reminder attempts for this invoice will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reminderLogs.map((log) => (
                <article
                  key={log.id}
                  className="rounded-2xl border border-violet-300/10 bg-[#1b0833]/65 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-violet-200/45">
                        {formatReminderType(log.reminder_type)}
                      </p>
                      <p className="mt-2 break-all text-sm font-semibold text-white">
                        To: {log.recipient_email || "Recipient unavailable"}
                      </p>
                      <p className="mt-1 text-xs text-violet-100/45">
                        {formatDateTime(log.sent_at || log.created_at)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                        log.status === "sent"
                          ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                          : log.status === "failed"
                            ? "border-rose-400/25 bg-rose-400/10 text-rose-300"
                            : "border-amber-400/25 bg-amber-400/10 text-amber-200"
                      }`}
                    >
                      {log.status === "sent"
                        ? "Sent to Resend"
                        : log.status === "failed"
                          ? "Failed"
                          : log.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  {log.email_subject ? (
                    <p className="mt-4 text-sm font-semibold text-violet-100">
                      Subject: {log.email_subject}
                    </p>
                  ) : null}

                  {log.error_message ? (
                    <p className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                      Failure reason: {log.error_message}
                    </p>
                  ) : null}

                  {log.email_body ? (
                    <details className="mt-4 rounded-xl border border-violet-300/15 bg-[#17042d]/60 p-4">
                      <summary className="cursor-pointer text-sm font-semibold text-violet-100">
                        View email content
                      </summary>
                      <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-violet-100/70">
                        {log.email_body}
                      </pre>
                    </details>
                  ) : null}

                  {log.resend_email_id ? (
                    <p className="mt-3 break-all text-[11px] text-violet-100/35">
                      Resend message ID: {log.resend_email_id}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>

        {!isPaid && (
          <section className={`${card} no-print mt-7`}>
            <SectionHeading
              number="06"
              title="Record a Payment"
              description="Record money received from your customer, including partial payments."
            />

            {message && (
              <div className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {message}
              </div>
            )}

            {error && (
              <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={recordPayment} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Payment Amount ({invoice.currency})
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max={remaining}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter amount received"
                    className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                  />
                  <p className="mt-2 text-xs text-violet-200/45">
                    Maximum: {formatAmount(remaining, invoice.currency)}
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                  >
                    <option>Bank Transfer</option>
                    <option>Cash</option>
                    <option>Credit Card</option>
                    <option>Debit Card</option>
                    <option>PayPal</option>
                    <option>Wise</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Reference Number (Optional)
                  </label>
                  <input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Transaction ID or reference"
                    className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-violet-100">
                  Payment Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Add any payment details..."
                  className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                />
              </div>

              <button
                type="submit"
                disabled={saving || remaining <= 0}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {saving ? "Recording Payment..." : "Record Payment →"}
              </button>
            </form>
          </section>
        )}

        {isPaid && (
          <div className="no-print mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-5 text-center text-emerald-300">
            This invoice has been fully paid. No remaining balance.
          </div>
        )}

        <footer className="no-print py-8 text-center text-xs text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }
          html,
          body {
            background: white !important;
          }
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          #invoice-document {
            width: 100% !important;
            margin: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #invoice-document section {
            break-inside: avoid;
            box-shadow: none !important;
          }
          main {
            background: white !important;
            padding: 0 !important;
          }
          main > div {
            max-width: none !important;
          }
        }
      `}</style>
    </main>
  );
}
