
"use client";

import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase";

type Customer = {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  created_at?: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");

  const supabase = createClient();

  async function loadCustomers() {
    setLoading(true);
    setMessage("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Please log in to manage customers.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load customers: " + error.message);
    } else {
      setCustomers((data || []) as Customer[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  async function addCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setMessage("Customer name is required.");
      return;
    }

    setSaving(true);
    setMessage("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please log in first.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("customers").insert({
      user_id: user.id,
      name: name.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      company: company.trim() || null,
    });

    if (error) {
      setMessage("Could not save customer: " + error.message);
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setMessage("Customer added successfully!");
      await loadCustomers();
    }

    setSaving(false);
  }

  async function deleteCustomer(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Could not delete customer: " + error.message);
    } else {
      setMessage("Customer deleted successfully.");
      await loadCustomers();
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <a href="/" className="text-2xl font-bold text-slate-900">
              Bill<span className="text-emerald-600">Chaser.</span>
            </a>
            <h1 className="mt-5 text-3xl font-bold text-slate-900">
              Customers
            </h1>
            <p className="mt-2 text-slate-500">
              Add and manage your customers in one place.
            </p>
          </div>

          <a
            href="/dashboard"
            className="rounded-lg border bg-white px-5 py-3 font-semibold text-slate-700"
          >
            Back to Dashboard
          </a>
        </header>

        {message && (
          <div className="mb-6 rounded-lg border bg-white p-4 text-slate-700">
            {message}
          </div>
        )}

        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">Add New Customer</h2>

          <form onSubmit={addCustomer} className="grid gap-4 md:grid-cols-2">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer name *"
              className="rounded-lg border p-3"
            />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="rounded-lg border p-3"
            />

            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number"
              className="rounded-lg border p-3"
            />

            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name"
              className="rounded-lg border p-3"
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 md:col-span-2"
            >
              {saving ? "Saving..." : "+ Add Customer"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Your Customers ({customers.length})
          </h2>

          {loading ? (
            <p className="text-slate-500">Loading customers...</p>
          ) : customers.length === 0 ? (
            <p className="py-8 text-center text-slate-500">
              No customers yet. Add your first customer above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Company</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id} className="border-b">
                      <td className="p-3 font-semibold">
                        {customer.name}
                      </td>
                      <td className="p-3">{customer.email || "—"}</td>
                      <td className="p-3">{customer.phone || "—"}</td>
                      <td className="p-3">{customer.company || "—"}</td>
                      <td className="p-3">
                        <button
                          onClick={() => deleteCustomer(customer.id)}
                          className="font-semibold text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
