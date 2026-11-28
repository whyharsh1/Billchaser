
"use client";

import { Suspense, useEffect, useState } from "react";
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
  status: string | null;
};

function InvoiceDetailsContent() {
  const params = useParams<{ id: string }>();
  const invoiceId = params.id;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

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
          if (active) setMessage("Please log in to view this invoice.");
          return;
        }

        const { data, error } = await supabase
          .from("invoices")
          .select("*")
          .eq("id", invoiceId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.error("Invoice loading error:", error);
          setMessage("Unable to load this invoice.");
          return;
        }

        if (!data) {
          setMessage("Invoice not found or you do not have access.");
          return;
        }

        setInvoice(data as Invoice);
      } catch (error) {
        console.error("Invoice details error:", error);
        if (active) {
          setMessage("Something went wrong while loading the invoice.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (invoiceId) loadInvoice();

    return () => {
      active = false;
    };
  }, [invoiceId]);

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

  function getStatus() {
    if (!invoice) return "Unpaid";

    if (invoice.status?.toLowerCase() === "paid") {
      return "Paid";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${invoice.due_date}T00:00:00`);

    if (dueDate < today) return "Overdue";
    return "Unpaid";
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-xl bg-white p-10 text-center">
          Loading invoice...
        </div>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-xl bg-white p-10 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Invoice unavailable
          </h1>
          <p className="mt-3 text-slate-600">{message}</p>
          <Link
            href="/invoices"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
          >
            Back to Invoices
          </Link>
        </div>
      </main>
    );
  }

  const status = getStatus();

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/invoices"
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            ← Back to Invoices
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Download / Print PDF
          </button>
        </div>

        <div
          id="invoice-document"
          className="rounded-xl bg-white p-6 shadow-sm sm:p-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
                Invoice
              </p>
              <h1 className="mt-2 text-4xl font-bold text-slate-900">
                {invoice.invoice_number}
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Thank you for your business.
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-sm text-slate-500">Payment Status</p>
              <span
                className={`mt-2 inline-block rounded-full px-4 py-2 text-sm font-semibold ${
                  status === "Paid"
                    ? "bg-green-100 text-green-800"
                    : status === "Overdue"
                    ? "bg-red-100 text-red-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-10 border-b border-slate-200 py-8 sm:grid-cols-2">
            <section>
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
                From
              </h2>
              <h3 className="text-xl font-bold text-slate-900">
                {invoice.issuer_name || "Business name not provided"}
              </h3>

              {invoice.issuer_email && (
                <p className="mt-2 break-all text-sm text-slate-600">
                  {invoice.issuer_email}
                </p>
              )}
              {invoice.issuer_phone && (
                <p className="mt-1 text-sm text-slate-600">
                  {invoice.issuer_phone}
                </p>
              )}
              {invoice.issuer_address && (
                <p className="mt-2 whitespace-pre-line text-sm text-slate-600">
                  {invoice.issuer_address}
                </p>
              )}
              {invoice.issuer_website && (
                <p className="mt-2 break-all text-sm text-blue-700">
                  {invoice.issuer_website}
                </p>
              )}
              {invoice.issuer_tax_id && (
                <p className="mt-2 text-sm text-slate-600">
                  Tax / GST / VAT: {invoice.issuer_tax_id}
                </p>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
                Bill To
              </h2>
              <h3 className="text-xl font-bold text-slate-900">
                {invoice.customer_name}
              </h3>

              {invoice.customer_email && (
                <p className="mt-2 break-all text-sm text-slate-600">
                  {invoice.customer_email}
                </p>
              )}
              {invoice.customer_phone && (
                <p className="mt-1 text-sm text-slate-600">
                  {invoice.customer_phone}
                </p>
              )}
              {invoice.customer_address && (
                <p className="mt-2 whitespace-pre-line text-sm text-slate-600">
                  {invoice.customer_address}
                </p>
              )}
              {invoice.customer_tax_id && (
                <p className="mt-2 text-sm text-slate-600">
                  Tax / GST / VAT: {invoice.customer_tax_id}
                </p>
              )}
            </section>
          </div>

          <div className="grid grid-cols-2 gap-6 border-b border-slate-200 py-8">
            <div>
              <p className="text-sm text-slate-500">Invoice Date</p>
              <p className="mt-2 font-semibold text-slate-900">
                {formatDate(invoice.issue_date)}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Due Date</p>
              <p className="mt-2 font-semibold text-slate-900">
                {formatDate(invoice.due_date)}
              </p>
            </div>
          </div>

          <div className="py-8">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Invoice Summary
            </h2>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="flex items-center justify-between bg-slate-50 p-5">
                <span className="font-medium text-slate-700">
                  Invoice Amount
                </span>
                <span className="text-lg font-semibold text-slate-900">
                  {formatAmount(invoice.amount, invoice.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 p-5">
                <span className="text-lg font-bold text-slate-900">
                  Total Due
                </span>
                <span className="text-2xl font-bold text-blue-700">
                  {formatAmount(invoice.amount, invoice.currency)}
                </span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className="border-t border-slate-200 py-6">
              <h2 className="mb-2 font-bold text-slate-900">Notes</h2>
              <p className="whitespace-pre-line text-sm text-slate-600">
                {invoice.notes}
              </p>
            </div>
          )}

          <div className="mt-8 border-t border-slate-200 pt-6 text-center">
            <p className="font-semibold text-slate-800">
              Thank you for your business!
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Invoice generated using BillChaser.
            </p>
          </div>
        </div>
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
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .no-print {
            display: none !important;
          }

          #invoice-document {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </main>
  );
}

export default function InvoiceDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-8">
          <div className="mx-auto max-w-4xl rounded-xl bg-white p-10 text-center">
            Loading invoice...
          </div>
        </main>
      }
    >
      <InvoiceDetailsContent />
    </Suspense>
  );
}
