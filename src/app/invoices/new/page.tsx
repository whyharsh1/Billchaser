
"use client";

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

        // Business / invoice issuer details
        issuer_name: issuer.business_name.trim(),
        issuer_email: issuer.business_email.trim() || null,
        issuer_phone: issuer.business_phone.trim() || null,
        issuer_address: issuer.business_address.trim() || null,
        issuer_website: issuer.business_website.trim() || null,
        issuer_tax_id: issuer.business_tax_id.trim() || null,

        // Customer / invoice recipient details
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || null,
        customer_phone: customerPhone.trim() || null,
        customer_address: customerAddress.trim() || null,
        customer_tax_id: customerTaxId.trim() || null,

        // Invoice details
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

  function inputClass() {
    return "w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          Create Invoice
        </h1>

        <p className="mb-8 text-slate-500">
          Add your business details, customer information and invoice details.
        </p>

        <form onSubmit={handleSave} className="space-y-8">
          {/* BUSINESS / ISSUER */}
          <section className="space-y-4 rounded-xl border border-slate-200 p-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                From — Your Business
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your saved business profile is filled in automatically.
                You can edit it for this invoice only.
              </p>
            </div>

            {profileLoading ? (
              <p className="text-sm text-slate-500">
                Loading your business profile...
              </p>
            ) : (
              <>
                <div>
                  <label className="mb-2 block font-medium">
                    Business / Your Name *
                  </label>
                  <input
                    value={issuer.business_name}
                    onChange={(e) =>
                      updateIssuer("business_name", e.target.value)
                    }
                    placeholder="Your business name"
                    required
                    className={inputClass()}
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Business Email
                  </label>
                  <input
                    type="email"
                    value={issuer.business_email}
                    onChange={(e) =>
                      updateIssuer("business_email", e.target.value)
                    }
                    placeholder="business@example.com"
                    className={inputClass()}
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Business Phone
                  </label>
                  <input
                    value={issuer.business_phone}
                    onChange={(e) =>
                      updateIssuer("business_phone", e.target.value)
                    }
                    placeholder="Business phone number"
                    className={inputClass()}
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Business Address
                  </label>
                  <textarea
                    rows={3}
                    value={issuer.business_address}
                    onChange={(e) =>
                      updateIssuer("business_address", e.target.value)
                    }
                    placeholder="Street, city, state, postal code, country"
                    className={inputClass()}
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Website
                  </label>
                  <input
                    type="text"
                    value={issuer.business_website}
                    onChange={(e) =>
                      updateIssuer("business_website", e.target.value)
                    }
                    placeholder="https://example.com"
                    className={inputClass()}
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Tax / GST / VAT Number
                  </label>
                  <input
                    value={issuer.business_tax_id}
                    onChange={(e) =>
                      updateIssuer("business_tax_id", e.target.value)
                    }
                    placeholder="Tax registration number"
                    className={inputClass()}
                  />
                </div>
              </>
            )}
          </section>

          {/* CUSTOMER / RECIPIENT */}
          <section className="space-y-4 rounded-xl border border-slate-200 p-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Bill To — Your Customer
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select an existing customer or enter new customer details.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Select Existing Customer
              </label>

              <select
                value={selectedCustomerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                disabled={customersLoading}
                className={inputClass()}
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

              <p className="mt-2 text-xs text-slate-500">
                {customers.length} saved customer(s) available.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Customer Name *
              </label>
              <input
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setSelectedCustomerId("");
                }}
                placeholder="Enter customer name"
                required
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Customer Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  setSelectedCustomerId("");
                }}
                placeholder="customer@example.com"
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Customer Phone
              </label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Customer phone number"
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Customer Address
              </label>
              <textarea
                rows={3}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Customer billing address"
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Customer Tax / GST / VAT Number
              </label>
              <input
                value={customerTaxId}
                onChange={(e) => setCustomerTaxId(e.target.value)}
                placeholder="Customer tax registration number"
                className={inputClass()}
              />
            </div>
          </section>

          {/* INVOICE DETAILS */}
          <section className="space-y-4 rounded-xl border border-slate-200 p-5">
            <h2 className="text-xl font-bold text-slate-900">
              Invoice Details
            </h2>

            <div>
              <label className="mb-2 block font-medium">
                Invoice Number *
              </label>
              <input
                name="invoiceNumber"
                type="text"
                placeholder="INV-001"
                required
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Invoice Amount *
              </label>
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter amount"
                required
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Currency
              </label>
              <select
                name="currency"
                defaultValue="USD"
                className={inputClass()}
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
              <label className="mb-2 block font-medium">
                Issue Date *
              </label>
              <input
                name="issueDate"
                type="date"
                required
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Due Date *
              </label>
              <input
                name="dueDate"
                type="date"
                required
                className={inputClass()}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Notes (Optional)
              </label>
              <textarea
                name="notes"
                rows={3}
                placeholder="Additional invoice details"
                className={inputClass()}
              />
            </div>
          </section>

          <button
            type="submit"
            disabled={loading || profileLoading}
            className="w-full rounded-lg bg-emerald-600 p-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Invoice"}
          </button>

          {message && (
            <p
              className={`text-center font-medium ${
                success ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
