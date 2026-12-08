
"use client";


import SponsorBar from "../../components/SponsorBar";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase";

type Customer = {
  id: string;
  name: string;
  email: string | null;
};

type BusinessProfile = {
  business_name: string;
  business_email: string;
  business_phone: string;
  business_address: string;
  business_website: string;
  business_tax_id: string;
};

const emptyProfile: BusinessProfile = {
  business_name: "",
  business_email: "",
  business_phone: "",
  business_address: "",
  business_website: "",
  business_tax_id: "",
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
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-500/15 font-bold text-violet-200 shadow-[0_0_20px_rgba(139,32,245,0.12)]">
        {number}
      </div>
      <div>
        <h2 className="text-lg font-bold text-white">{title}</h2>
        <p className="mt-1 text-sm text-violet-100/50">{description}</p>
      </div>
    </div>
  );
}

export default function NewInvoice() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerTaxId, setCustomerTaxId] = useState("");

  const [issuer, setIssuer] = useState<BusinessProfile>(emptyProfile);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    async function loadPageData() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          setMessage("Please log in to create an invoice.");
          return;
        }

        const [customerResult, profileResult] = await Promise.all([
          supabase
            .from("customers")
            .select("id, name, email")
            .eq("user_id", user.id)
            .order("name", { ascending: true }),

          supabase
            .from("reminder_settings")
            .select(
              "business_name, business_email, business_phone, business_address, business_website, business_tax_id"
            )
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

        if (customerResult.error) {
          setMessage(
            "Could not load customers: " + customerResult.error.message
          );
        } else {
          setCustomers((customerResult.data || []) as Customer[]);
        }

        if (profileResult.error) {
          setMessage(
            "Could not load business profile: " +
              profileResult.error.message
          );
        } else if (profileResult.data) {
          setIssuer({
            business_name: profileResult.data.business_name || "",
            business_email: profileResult.data.business_email || "",
            business_phone: profileResult.data.business_phone || "",
            business_address: profileResult.data.business_address || "",
            business_website: profileResult.data.business_website || "",
            business_tax_id: profileResult.data.business_tax_id || "",
          });
        }
      } catch (error) {
        console.error("Invoice page loading error:", error);
        setMessage("Something went wrong while loading invoice details.");
      } finally {
        setCustomersLoading(false);
        setProfileLoading(false);
      }
    }

    loadPageData();
  }, []);

  function updateIssuer(field: keyof BusinessProfile, value: string) {
    setIssuer((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleCustomerChange(customerId: string) {
    setSelectedCustomerId(customerId);

    if (!customerId) {
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setCustomerAddress("");
      setCustomerTaxId("");
      return;
    }

    const customer = customers.find((item) => item.id === customerId);

    if (customer) {
      setCustomerName(customer.name || "");
      setCustomerEmail(customer.email || "");
      setCustomerPhone("");
      setCustomerAddress("");
      setCustomerTaxId("");
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;

    setMessage("");
    setSuccess(false);
    setLoading(true);

    try {
      const formData = new FormData(form);

      const invoiceNumber = String(
        formData.get("invoiceNumber") || ""
      ).trim();

      const amount = Number(formData.get("amount"));
      const currency = String(formData.get("currency"));
      const issueDate = String(formData.get("issueDate") || "");
      const dueDate = String(formData.get("dueDate") || "");
      const notes = String(formData.get("notes") || "");

      if (!issuer.business_name.trim()) {
        setMessage("Please enter your business name in the From section.");
        return;
      }

      if (!customerName.trim()) {
        setMessage("Please select or enter a customer name.");
        return;
      }

      if (!invoiceNumber) {
        setMessage("Please enter an invoice number.");
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        setMessage("Please enter a valid invoice amount.");
        return;
      }

      if (!issueDate || !dueDate) {
        setMessage("Please select both invoice dates.");
        return;
      }

      if (dueDate < issueDate) {
        setMessage("Due date cannot be before issue date.");
        return;
      }

      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setMessage("Please log in before creating an invoice.");
        return;
      }

      const { error } = await supabase.from("invoices").insert({
        user_id: user.id,

        issuer_name: issuer.business_name.trim(),
        issuer_email: issuer.business_email.trim() || null,
        issuer_phone: issuer.business_phone.trim() || null,
        issuer_address: issuer.business_address.trim() || null,
        issuer_website: issuer.business_website.trim() || null,
        issuer_tax_id: issuer.business_tax_id.trim() || null,

        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || null,
        customer_phone: customerPhone.trim() || null,
        customer_address: customerAddress.trim() || null,
        customer_tax_id: customerTaxId.trim() || null,

        invoice_number: invoiceNumber,
        amount,
        currency,
        issue_date: issueDate,
        due_date: dueDate,
        notes,
      });

      if (error) {
        setMessage("Database error: " + error.message);
        return;
      }

      setSuccess(true);
      setMessage("Invoice saved successfully!");

      form.reset();

      setSelectedCustomerId("");
      setCustomerName("");
      setCustomerEmail("");
      setCustomerPhone("");
      setCustomerAddress("");
      setCustomerTaxId("");
    } catch (error) {
      console.error("Invoice save error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const cardClass =
    "rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:p-8";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#17042d] px-4 py-7 text-white sm:px-6 lg:px-10">
      {/* Background glow */}
      <div className="pointer-events-none absolute -left-48 -top-32 h-[550px] w-[550px] rounded-full bg-violet-600/25 blur-[150px]" />
      <div className="pointer-events-none absolute -right-48 top-40 h-[500px] w-[500px] rounded-full bg-fuchsia-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-600/20 blur-[150px]" />

      <div className="relative mx-auto max-w-6xl">
        {/* Header and logo */}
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

        {/* Page title */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#35105a] via-[#241044] to-[#18072f] p-7 shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-[90px]" />
          <div className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-60 rounded-full bg-violet-500/20 blur-[80px]" />

          <div className="relative max-w-2xl">
            <span className="inline-flex rounded-full border border-violet-300/25 bg-white/[0.07] px-4 py-2 text-xs font-bold tracking-wider text-violet-200">
              INVOICE MANAGEMENT
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Create a new invoice
            </h1>
            <p className="mt-3 text-sm leading-7 text-violet-100/65 sm:text-base">
              Add your business and customer details, enter the payment
              information and create a professional invoice.
            </p>
          </div>
        </section>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Business details */}
          <section className={cardClass}>
            <SectionHeading
              number="01"
              title="Your Business"
              description="The business issuing this invoice."
            />

            {profileLoading ? (
              <p className="rounded-xl border border-violet-300/15 bg-[#1b0833] p-5 text-sm text-violet-100/50">
                Loading your saved business profile...
              </p>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Business / Your Name *</label>
                  <input
                    value={issuer.business_name}
                    onChange={(e) =>
                      updateIssuer("business_name", e.target.value)
                    }
                    placeholder="Your business name"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Business Email</label>
                  <input
                    type="email"
                    value={issuer.business_email}
                    onChange={(e) =>
                      updateIssuer("business_email", e.target.value)
                    }
                    placeholder="business@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Business Phone</label>
                  <input
                    value={issuer.business_phone}
                    onChange={(e) =>
                      updateIssuer("business_phone", e.target.value)
                    }
                    placeholder="Business phone number"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Website</label>
                  <input
                    value={issuer.business_website}
                    onChange={(e) =>
                      updateIssuer("business_website", e.target.value)
                    }
                    placeholder="https://example.com"
                    className={inputClass}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Business Address</label>
                  <textarea
                    rows={3}
                    value={issuer.business_address}
                    onChange={(e) =>
                      updateIssuer("business_address", e.target.value)
                    }
                    placeholder="Street, city, state, postal code, country"
                    className={inputClass}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>
                    Tax / GST / VAT Number
                  </label>
                  <input
                    value={issuer.business_tax_id}
                    onChange={(e) =>
                      updateIssuer("business_tax_id", e.target.value)
                    }
                    placeholder="Tax registration number"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Customer details */}
          <section className={cardClass}>
            <SectionHeading
              number="02"
              title="Customer Details"
              description="Choose an existing customer or add a new one."
            />

            <div className="mb-6 rounded-2xl border border-violet-300/15 bg-violet-500/[0.08] p-5">
              <label className="mb-2 block text-sm font-bold text-violet-100">
                Select Existing Customer
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                disabled={customersLoading}
                className={inputClass}
              >
                <option value="">
                  {customersLoading
                    ? "Loading customers..."
                    : "Choose a customer or enter manually"}
                </option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.email ? ` (${customer.email})` : ""}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-violet-200/50">
                {customers.length} saved customer(s) available.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Customer Name *</label>
                <input
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setSelectedCustomerId("");
                  }}
                  placeholder="Enter customer name"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Customer Email</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    setSelectedCustomerId("");
                  }}
                  placeholder="customer@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Customer Phone</label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Customer phone number"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Customer Tax / GST / VAT Number
                </label>
                <input
                  value={customerTaxId}
                  onChange={(e) => setCustomerTaxId(e.target.value)}
                  placeholder="Customer tax registration number"
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Customer Address</label>
                <textarea
                  rows={3}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Customer billing address"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Invoice details */}
          <section className={cardClass}>
            <SectionHeading
              number="03"
              title="Invoice Information"
              description="Set the amount, currency and payment dates."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Invoice Number *</label>
                <input
                  name="invoiceNumber"
                  type="text"
                  placeholder="INV-001"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Invoice Amount *</label>
                <input
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Currency</label>
                <select
                  name="currency"
                  defaultValue="USD"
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

              <div>
                <label className={labelClass}>Issue Date *</label>
                <input
                  name="issueDate"
                  type="date"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Due Date *</label>
                <input
                  name="dueDate"
                  type="date"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Payment Terms</label>
                <div className="flex min-h-[46px] items-center rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 text-sm text-violet-100/50">
                  Payment due by the selected due date
                </div>
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Additional Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  rows={4}
                  placeholder="Add payment instructions or any additional invoice details..."
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Success or error message */}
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

          {/* Form actions */}
          <div className="flex flex-col-reverse justify-between gap-4 rounded-3xl border border-violet-300/15 bg-[#240b42]/90 p-5 shadow-xl sm:flex-row sm:items-center sm:p-6">
            <Link
              href="/invoices"
              className="rounded-xl border border-violet-300/20 px-6 py-3 text-center text-sm font-semibold text-violet-100/75 transition hover:bg-white/[0.07]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading || profileLoading}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-8 py-3.5 text-sm font-bold text-white shadow-[0_8px_30px_rgba(139,32,245,0.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Saving Invoice..." : "Save Invoice →"}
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
