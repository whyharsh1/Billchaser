
"use client";


import SponsorBar from "../components/SponsorBar";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

type Customer = {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  created_at?: string;
};

export default function CustomersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("Please log in to view your clients.");
        setCustomers([]);
        return;
      }

      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setCustomers((data || []) as Customer[]);
      setMessage("");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function addCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!name.trim()) {
      setMessage("Please enter the customer name.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again.");
      }

      const { error } = await supabase.from("customers").insert({
        user_id: user.id,
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
      });

      if (error) throw error;

      setName("");
      setEmail("");
      setPhone("");
      setAddress("");
      setFormOpen(false);
      setMessage("Customer added successfully.");

      await loadCustomers();
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to add customer."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCustomer(customer: Customer) {
    const confirmed = window.confirm(
      `Delete ${customer.name}? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(customer.id);
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please log in again.");
      }

      const { data, error } = await supabase
        .from("customers")
        .delete()
        .eq("id", customer.id)
        .eq("user_id", user.id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error("Customer could not be deleted.");
      }

      setCustomers((current) =>
        current.filter((item) => item.id !== customer.id)
      );

      setMessage("Customer deleted successfully.");
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete customer."
      );
      await loadCustomers();
    } finally {
      setDeletingId(null);
    }
  }

  const filteredCustomers = customers.filter((customer) => {
    const term = search.toLowerCase().trim();

    return (
      !term ||
      customer.name?.toLowerCase().includes(term) ||
      customer.email?.toLowerCase().includes(term) ||
      customer.phone?.toLowerCase().includes(term)
    );
  });

  const navClass =
    "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">
      {/* Homepage-style violet lighting */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1500px]">
        {/* Header */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#8B20F5] text-2xl font-black text-white shadow-lg shadow-violet-500/25">
                B
              </span>
              <span className="text-3xl font-extrabold tracking-tight text-white">
                BillChaser<span className="text-violet-300">.</span>
              </span>
            </Link>

            <p className="mt-2 text-sm text-violet-100/55">
              Your business payments, under control.
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            <Link href="/dashboard" className={navClass}>Dashboard</Link>
            <Link href="/invoices" className={navClass}>My Invoices</Link>
            <Link
              href="/customers"
              className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white"
            >
              Clients
            </Link>
            <Link href="/settings" className={navClass}>Settings</Link>
            <Link href="/account" className={navClass}>My Account</Link>
            <Link href="/sponsors" className={navClass}>Sponsors</Link>
            <Link
              href="/invoices/new"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
            >
              + Create Invoice
            </Link>
          </nav>
        </header>

        <SponsorBar />

        {/* Page heading */}
        <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-violet-200">
              Customer management
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight">
              Your Clients
            </h1>
            <p className="mt-3 text-violet-100/60">
              Keep customer details organised and create invoices faster.
            </p>
          </div>

          <button
            onClick={() => setFormOpen(!formOpen)}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110"
          >
            {formOpen ? "Close form" : "+ Add Customer"}
          </button>
        </section>

        {message && (
          <div className="mb-6 rounded-xl border border-violet-300/20 bg-violet-500/10 px-5 py-4 text-sm text-violet-100">
            {message}
          </div>
        )}

        {/* Customer summary */}
        <section className="mb-8 grid gap-5 sm:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-violet-200/15 bg-gradient-to-br from-violet-500/25 to-[#170d29]/90 p-6 shadow-xl shadow-black/20">
            <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-violet-400/20 blur-3xl" />
            <p className="relative text-sm text-violet-100/65">Total clients</p>
            <p className="relative mt-4 text-4xl font-extrabold">{customers.length}</p>
            <p className="relative mt-3 text-xs text-violet-100/45">All saved customers</p>
          </div>

          <div className="rounded-2xl border border-violet-200/15 bg-[#25113e]/65 p-6 shadow-xl shadow-black/20 backdrop-blur-xl">
            <p className="text-sm text-violet-100/65">Currently displayed</p>
            <p className="mt-4 text-4xl font-extrabold">{filteredCustomers.length}</p>
            <p className="mt-3 text-xs text-violet-100/45">Matching your search</p>
          </div>
        </section>

        {/* Add customer form */}
        {formOpen && (
          <section className="mb-8 rounded-2xl border border-violet-300/20 bg-[#1c0c34]/90 p-6 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-8">
            <h2 className="text-xl font-bold">Add a new customer</h2>
            <p className="mt-2 text-sm text-violet-100/50">
              Save customer details for easier invoice creation.
            </p>

            <form onSubmit={addCustomer} className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-violet-100/70">
                  Customer name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter customer name"
                  className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/30 focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-violet-100/70">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/30 focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-violet-100/70">
                  Phone number
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/30 focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-violet-100/70">
                  Address
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter customer address"
                  className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/30 focus:border-violet-400"
                />
              </div>

              <div className="flex flex-wrap gap-3 md:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/20 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save customer"}
                </button>

                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-violet-300/20 px-6 py-3 text-sm font-semibold text-violet-100/75 hover:bg-violet-500/10"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Customer list */}
        <section className="overflow-hidden rounded-2xl border border-violet-200/15 bg-[#190d2c]/85 shadow-2xl shadow-black/20 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-200/10 p-6">
            <div>
              <h2 className="text-xl font-bold">All clients</h2>
              <p className="mt-1 text-sm text-violet-100/50">
                Your saved customer directory.
              </p>
            </div>

            <button
              onClick={loadCustomers}
              disabled={loading}
              className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-violet-100 transition hover:bg-violet-500/10 disabled:opacity-50"
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="border-b border-violet-200/10 p-5">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name, email or phone..."
              className="w-full rounded-xl border border-violet-300/20 bg-[#100821] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/35 focus:border-violet-400"
            />
          </div>

          {loading ? (
            <div className="p-16 text-center text-violet-100/55">
              Loading your customers...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-3xl text-violet-200">
                ♙
              </div>
              <h3 className="text-xl font-bold">
                {customers.length === 0 ? "No customers yet" : "No matching customers"}
              </h3>
              <p className="mt-2 text-sm text-violet-100/50">
                {customers.length === 0
                  ? "Add your first customer to build your client directory."
                  : "Try another name, email or phone number."}
              </p>
              {customers.length === 0 && (
                <button
                  onClick={() => setFormOpen(true)}
                  className="mt-6 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3 text-sm font-bold text-white"
                >
                  + Add your first customer
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-violet-500/[0.09] text-xs uppercase tracking-wider text-violet-100/55">
                  <tr>
                    <th className="px-6 py-5">Customer</th>
                    <th className="px-6 py-5">Email</th>
                    <th className="px-6 py-5">Phone</th>
                    <th className="px-6 py-5">Address</th>
                    <th className="px-6 py-5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="border-t border-violet-200/10 transition hover:bg-violet-500/[0.06]"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 font-bold text-violet-200">
                            {customer.name?.charAt(0)?.toUpperCase() || "C"}
                          </div>
                          <span className="font-semibold text-white">
                            {customer.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-sm text-violet-100/65">
                        {customer.email || "—"}
                      </td>
                      <td className="px-6 py-5 text-sm text-violet-100/65">
                        {customer.phone || "—"}
                      </td>
                      <td className="px-6 py-5 text-sm text-violet-100/65">
                        {customer.address || "—"}
                      </td>
                      <td className="px-6 py-5">
                        <button
                          onClick={() => deleteCustomer(customer)}
                          disabled={deletingId === customer.id}
                          className="rounded-lg border border-rose-400/25 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10 disabled:opacity-40"
                        >
                          {deletingId === customer.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-violet-200/10 px-6 py-4 text-xs text-violet-100/40">
            Showing {filteredCustomers.length} of {customers.length} customers
          </div>
        </section>

        <footer className="py-8 text-center text-sm text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
