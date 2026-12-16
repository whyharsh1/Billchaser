"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

type InvoiceDraft = {
  customerName: string;
  customerEmail: string;
  invoiceNumber: string;
  amount: string;
  currency: string;
  issueDate: string;
  dueDate: string;
  notes: string;
};

const emptyDraft: InvoiceDraft = {
  customerName: "", customerEmail: "", invoiceNumber: "", amount: "",
  currency: "USD", issueDate: "", dueDate: "", notes: ""
};

function normaliseDate(value: string): string {
  const candidate = value.trim();
  if (!candidate) return "";
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(candidate);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const us = /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{2,4})$/.exec(value.trim());
  if (us) {
    // Dates with both day and month <= 12 are ambiguous internationally.
    // Do not guess; leave them for the user to review.
    const first = Number(us[1]);
    const second = Number(us[2]);
    if (first <= 12 && second <= 12) return "";
    const day = first > 12 ? first : second;
    const month = first > 12 ? second : first;
    const year = us[3].length === 2 ? `20${us[3]}` : us[3];
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) return "";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

function labelValue(text: string, labels: string): string {
  const match = new RegExp(`(?:${labels})\\s*[:#-]?\\s*([^\\n]{2,90})`, "i").exec(text);
  return match?.[1]?.trim().replace(/\s{2,}/g, " ") || "";
}

function extractDraft(text: string): InvoiceDraft {
  const flattened = text.replace(/\r/g, "\n");
  const invoiceNumber =
    labelValue(flattened, "invoice\\s*(?:number|no\\.?|#|id)?|bill\\s*(?:number|no\\.?)") ||
    /\b(INV[-/ ]?[A-Z0-9][A-Z0-9/-]{2,})\b/i.exec(flattened)?.[1] || "";

  const emailMatches = flattened.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  const customerSection = /(?:bill to|billed to|customer|client)\s*:?\s*([\s\S]{0,180})/i.exec(flattened)?.[1] || "";
  const customerName = customerSection.split("\n").map((line) => line.trim()).find((line) =>
    line && !/@/.test(line) && !/^(?:invoice|date|email|phone|address|tax|gst|vat)\b/i.test(line)
  ) || "";

  const emailInCustomerSection = customerSection.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  const amountMatch =
    /(?:^|\n)\s*(?:amount\s+due|balance\s+due|total\s+due|grand\s+total|invoice\s+total|total\s+amount|total)\s*[:\-]?\s*(USD|EUR|GBP|INR|CAD|AUD|JPY|SGD|CHF|AED|[$€£₹])?\s*([\d,]+(?:\.\d{1,3})?)/im.exec(flattened);
  const amount = amountMatch ? amountMatch[2].replace(/,/g, "") : "";

  const dueRaw = labelValue(flattened, "due\\s+date|payment\\s+due|pay\\s+by");
  const issueRaw = labelValue(flattened, "invoice\\s+date|issue\\s+date|date\\s+issued");
  const dueDate = normaliseDate(dueRaw);
  const issueDate = normaliseDate(issueRaw);

  const currencyText = `${amountMatch?.[1] || ""} ${flattened.slice(0, 1800)}`.toUpperCase();
  let currency = "USD";
  if (/\bINR\b|₹/.test(currencyText)) currency = "INR";
  else if (/\bEUR\b|€/.test(currencyText)) currency = "EUR";
  else if (/\bGBP\b|£/.test(currencyText)) currency = "GBP";
  else if (/\bCAD\b/.test(currencyText)) currency = "CAD";
  else if (/\bAUD\b/.test(currencyText)) currency = "AUD";
  else if (/\bJPY\b|¥/.test(currencyText)) currency = "JPY";
  else if (/\bSGD\b/.test(currencyText)) currency = "SGD";
  else if (/\bCHF\b/.test(currencyText)) currency = "CHF";
  else if (/\bAED\b/.test(currencyText)) currency = "AED";

  return {
    customerName: customerName.slice(0, 80),
    customerEmail: emailInCustomerSection || emailMatches[0] || "",
    invoiceNumber: invoiceNumber.slice(0, 60),
    amount,
    currency,
    issueDate,
    dueDate,
    notes: ""
  };
}

export default function ImportPdfInvoicePage() {
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<InvoiceDraft>(emptyDraft);
  const [issuer, setIssuer] = useState({ business_name: "", business_email: "", business_phone: "", business_address: "", business_website: "", business_tax_id: "" });
  const [message, setMessage] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsed, setParsed] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("reminder_settings")
        .select("business_name, business_email, business_phone, business_address, business_website, business_tax_id")
        .eq("user_id", user.id).maybeSingle();
      if (data) setIssuer({
        business_name: data.business_name || "",
        business_email: data.business_email || "",
        business_phone: data.business_phone || "",
        business_address: data.business_address || "",
        business_website: data.business_website || "",
        business_tax_id: data.business_tax_id || ""
      });
    }
    void loadProfile();
  }, []);

  function setField(field: keyof InvoiceDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function parsePdf() {
    if (!file) { setMessage("Choose a PDF invoice first."); return; }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setMessage("Only PDF files are supported."); return;
    }
    if (file.size > 12 * 1024 * 1024) { setMessage("PDF must be 12 MB or smaller."); return; }

    setParsing(true); setMessage("");
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const data = new Uint8Array(await file.arrayBuffer());
      const pdf = await pdfjs.getDocument({ data }).promise;
      if (pdf.numPages > 25) throw new Error("This PDF has more than 25 pages. Please upload a shorter invoice document.");
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const rows = new Map<number, Array<{ x: number; text: string }>>();
        for (const item of content.items) {
          if (!("str" in item) || !item.str.trim() || !("transform" in item)) continue;
          const transform = item.transform as number[];
          const x = Number(transform[4] || 0);
          const y = Number(transform[5] || 0);
          const rowKey = Math.round(y / 2) * 2;
          const row = rows.get(rowKey) || [];
          row.push({ x, text: item.str.trim() });
          rows.set(rowKey, row);
        }
        const pageLines = [...rows.entries()]
          .sort((a, b) => b[0] - a[0])
          .map(([, row]) => row.sort((a, b) => a.x - b.x).map((item) => item.text).join(" "));
        pages.push(pageLines.join("\n"));
      }
      const extractedText = pages.join("\n");
      if (extractedText.trim().length < 20) {
        throw new Error("This PDF contains no selectable text. Scanned/image-only PDFs need OCR, which is not enabled in this first version.");
      }
      const nextDraft = extractDraft(extractedText);
      setDraft(nextDraft);
      setParsed(true);
      const missing = ["customerName", "invoiceNumber", "amount", "issueDate", "dueDate"].filter((key) => !nextDraft[key as keyof InvoiceDraft]);
      setMessage(missing.length
        ? `PDF read successfully. Please review and complete: ${missing.join(", ")}.`
        : "PDF read successfully. Review every extracted field before saving.");
      await pdf.destroy();
    } catch (error) {
      console.error("PDF invoice extraction error:", error);
      setMessage(error instanceof Error ? error.message : "Could not read this PDF.");
    } finally {
      setParsing(false);
    }
  }

  async function saveInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage("");
    let uploadedPath = "";
    try {
      if (!file) throw new Error("Choose an invoice PDF.");
      if (!draft.customerName.trim() || !draft.invoiceNumber.trim() || !draft.amount || !draft.issueDate || !draft.dueDate) {
        throw new Error("Complete the customer name, invoice number, amount, issue date and due date.");
      }
      const amount = Number(draft.amount);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid invoice amount.");
      if (draft.dueDate < draft.issueDate) throw new Error("Due date cannot be before issue date.");
      if (!issuer.business_name.trim()) throw new Error("Add your business name in your business profile before saving an invoice.");

      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Please log in again.");

      const fileId = crypto.randomUUID();
      const { data: duplicateInvoice, error: duplicateError } = await supabase
        .from("invoices")
        .select("id")
        .eq("user_id", user.id)
        .eq("invoice_number", draft.invoiceNumber.trim())
        .limit(1)
        .maybeSingle();
      if (duplicateError) throw duplicateError;
      if (duplicateInvoice) throw new Error("This invoice number already exists in your workspace. Check the existing invoice before importing it again.");

      uploadedPath = `${user.id}/${fileId}.pdf`;
      const { error: uploadError } = await supabase.storage.from("invoice-pdfs").upload(uploadedPath, file, {
        contentType: "application/pdf", upsert: false
      });
      if (uploadError) throw new Error("PDF upload failed: " + uploadError.message);

      const { data: saved, error: insertError } = await supabase.from("invoices").insert({
        user_id: user.id,
        issuer_name: issuer.business_name.trim(),
        issuer_email: issuer.business_email || null,
        issuer_phone: issuer.business_phone || null,
        issuer_address: issuer.business_address || null,
        issuer_website: issuer.business_website || null,
        issuer_tax_id: issuer.business_tax_id || null,
        customer_name: draft.customerName.trim(),
        customer_email: draft.customerEmail.trim() || null,
        invoice_number: draft.invoiceNumber.trim(),
        amount,
        amount_paid: 0,
        currency: draft.currency,
        issue_date: draft.issueDate,
        due_date: draft.dueDate,
        notes: draft.notes || null,
        status: "Unpaid",
        pdf_storage_path: uploadedPath,
        pdf_file_name: file.name,
        pdf_mime_type: "application/pdf"
      }).select("id").single();

      if (insertError) throw new Error("Invoice could not be saved: " + insertError.message);
      setMessage(`Invoice ${draft.invoiceNumber} saved and PDF securely stored.`);
      setFile(null);
      setDraft(emptyDraft);
      setParsed(false);
      window.location.assign(`/invoices/${saved.id}/details`);
    } catch (error) {
      if (uploadedPath) {
        const supabase = createClient();
        await supabase.storage.from("invoice-pdfs").remove([uploadedPath]);
      }
      setMessage(error instanceof Error ? error.message : "Unable to save invoice.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-2 w-full rounded-xl border border-[#dfe4ef] bg-white px-3 py-3 text-sm text-[#222b3f] outline-none focus:border-[#8198e9] focus:ring-4 focus:ring-[#dce5ff]";
  const fields: { key: keyof InvoiceDraft; label: string; type?: string; required?: boolean }[] = [
    { key: "customerName", label: "Customer name", required: true },
    { key: "customerEmail", label: "Customer email", type: "email" },
    { key: "invoiceNumber", label: "Invoice number", required: true },
    { key: "amount", label: "Invoice total", type: "number", required: true },
    { key: "issueDate", label: "Issue date", type: "date", required: true },
    { key: "dueDate", label: "Due date", type: "date", required: true }
  ];

  return (
    <main className="min-h-screen bg-[#f7f8fb] px-4 py-8 text-[#141a29] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div><Link href="/invoices" className="text-sm text-[#5264aa]">← Back to invoices</Link><h1 className="mt-4 text-3xl font-semibold tracking-tight">Import invoice PDF</h1><p className="mt-2 text-sm text-[#727b8d]">Upload an existing invoice. BillChaser extracts the details, lets you review them, and saves the original PDF securely.</p></div>
          <Link href="/invoices/new" className="rounded-xl border border-[#dfe4ef] bg-white px-4 py-3 text-sm font-semibold">Enter manually</Link>
        </header>
        <section className="rounded-2xl border border-[#e5e8ef] bg-white p-6 shadow-sm">
          <label className="block text-sm font-semibold">Invoice PDF
            <input type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] || null); setParsed(false); setMessage(""); }} className="mt-3 block w-full rounded-xl border border-dashed border-[#bdc8e2] bg-[#f8faff] p-4 text-sm"/>
          </label>
          {file ? <p className="mt-2 text-xs text-[#7a8496]">{file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB</p> : null}
          <button type="button" onClick={() => void parsePdf()} disabled={!file || parsing} className="mt-4 rounded-xl bg-[#1b48e8] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{parsing ? "Reading invoice PDF…" : "Extract invoice details"}</button>
        </section>

        {parsed ? <form onSubmit={saveInvoice} className="mt-6 rounded-2xl border border-[#e5e8ef] bg-white p-6 shadow-sm">
          <div className="mb-5"><h2 className="text-lg font-semibold">Review extracted information</h2><p className="mt-1 text-sm text-[#778092]">PDF extraction can be imperfect. Check each field and correct it before saving.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => <label key={field.key} className="block text-sm font-medium">{field.label}{field.required ? " *" : ""}
              <input className={inputClass} type={field.type || "text"} required={field.required} step={field.type === "number" ? "0.01" : undefined} min={field.type === "number" ? "0.01" : undefined} value={draft[field.key]} onChange={(e) => setField(field.key, e.target.value)} />
            </label>)}
            <label className="block text-sm font-medium">Currency
              <select value={draft.currency} onChange={(e) => setField("currency", e.target.value)} className={inputClass}>
                {["USD","EUR","GBP","INR","CAD","AUD","JPY","SGD","CHF","AED"].map((currency) => <option key={currency} value={currency}>{currency}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium sm:col-span-2">Additional notes
              <textarea value={draft.notes} onChange={(e) => setField("notes", e.target.value)} rows={3} className={inputClass}/>
            </label>
          </div>
          <div className="mt-6 rounded-xl bg-[#f5f7fb] p-4 text-sm text-[#697386]"><p className="font-semibold text-[#303b54]">Business profile</p><p className="mt-1">{issuer.business_name || "Not configured"} · {issuer.business_email || "No business email saved"}</p><Link href="/settings/reminders" className="mt-2 inline-block text-xs font-semibold text-[#4161c5]">Update business profile →</Link></div>
          <button disabled={saving} className="mt-6 rounded-xl bg-[#1b48e8] px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving invoice and PDF…" : "Save invoice and PDF"}</button>
        </form> : null}
        {message ? <p role="status" className="mt-4 rounded-xl bg-white p-4 text-sm text-[#53627b]">{message}</p> : null}
        <p className="mt-5 text-xs leading-5 text-[#8991a0]">First version supports text-based PDFs. Image-only/scanned PDFs require OCR and will be supported separately. Uploaded files are stored in a private workspace folder.</p>
      </div>
    </main>
  );
}
