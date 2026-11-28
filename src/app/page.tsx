
import Link from "next/link";

const invoices = [
  { name: "Acme Studio", id: "INV-2026-001", amount: "$4,500", due: "Overdue by 8 days", status: "Overdue" },
  { name: "Bright Media", id: "INV-2026-002", amount: "$2,800", due: "Due in 2 days", status: "Due soon" },
  { name: "Nova Consulting", id: "INV-2026-003", amount: "$1,250", due: "Paid on Nov 22", status: "Paid" },
];

const features = [
  { icon: "📄", title: "Track every invoice", description: "Keep all your customer invoices organised in one simple dashboard." },
  { icon: "⏰", title: "Never miss a payment", description: "Know which invoices are due soon and which payments are overdue." },
  { icon: "✉️", title: "Automated reminders", description: "Send professional payment reminders without chasing customers manually." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#14213d]">
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 md:px-16">
        <Link href="/" className="text-2xl font-extrabold tracking-tight">
          Bill<span className="text-emerald-600">Chaser.</span>
        </Link>

        <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-emerald-600">Features</a>
          <Link href="/dashboard" className="hover:text-emerald-600">Dashboard</Link>
          <Link href="/invoices" className="hover:text-emerald-600">Invoices</Link>
          <a href="#pricing" className="hover:text-emerald-600">Pricing</a>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/invoices/new" className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700">
            + Create Invoice
          </Link>
          <Link href="/signup" className="rounded-xl bg-[#14213d] px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700">
            Get started →
          </Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:px-16 md:py-28">
        <div>
          <span className="inline-block rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
            ✦ Simple payment management
          </span>

          <h1 className="mt-7 text-5xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Stop chasing payments.
            <span className="text-emerald-600"> Start getting paid.</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
            Manage invoices, track overdue payments and send smart reminders.
            Spend less time following up and more time growing your business.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link href="/dashboard" className="rounded-xl bg-emerald-600 px-7 py-4 font-semibold text-white shadow-lg hover:bg-emerald-700">
              Open Dashboard →
            </Link>
            <Link href="/invoices/new" className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold text-slate-700 hover:bg-slate-50">
              Create Invoice
            </Link>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            Built for freelancers, agencies and small businesses.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-200/70 md:p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Your overview</p>
              <h2 className="mt-1 text-2xl font-bold">Payment dashboard</h2>
            </div>
            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">Demo data</span>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Outstanding</p>
              <p className="mt-2 text-2xl font-extrabold">$8,550</p>
              <p className="mt-1 text-xs text-slate-500">2 unpaid invoices</p>
            </div>
            <div className="rounded-2xl bg-red-50 p-4">
              <p className="text-sm text-red-600">Overdue</p>
              <p className="mt-2 text-2xl font-extrabold text-red-700">$4,500</p>
              <p className="mt-1 text-xs text-red-600">Needs attention</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Collected</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-800">$1,250</p>
              <p className="mt-1 text-xs text-emerald-700">This month</p>
            </div>
            <div className="rounded-2xl bg-blue-50 p-4">
              <p className="text-sm text-blue-700">Total invoices</p>
              <p className="mt-2 text-2xl font-extrabold text-blue-800">3</p>
              <p className="mt-1 text-xs text-blue-700">Across all customers</p>
            </div>
          </div>

          <div className="mt-7">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Recent invoices</h3>
              <Link href="/invoices" className="text-sm font-semibold text-emerald-700 hover:underline">
                View all →
              </Link>
            </div>

            <div className="space-y-4">
              {invoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-semibold">{invoice.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{invoice.id}</p>
                    <p className="mt-1 text-xs text-slate-500">{invoice.due}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-bold">{invoice.amount}</p>
                    <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      invoice.status === "Overdue"
                        ? "bg-red-50 text-red-700"
                        : invoice.status === "Paid"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}>
                      {invoice.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            Illustrative sample data — not real customer records.
          </p>
        </div>
      </section>

      <section id="features" className="bg-white px-6 py-20 md:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-semibold text-emerald-600">WHY BILL CHASER?</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-4xl">
              Get paid without the follow-up stress.
            </h2>
            <p className="mt-4 text-slate-600">
              Everything you need to stay on top of incoming payments.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-slate-200 p-7 transition hover:-translate-y-1 hover:shadow-xl">
                <span className="text-3xl">{feature.icon}</span>
                <h3 className="mt-5 text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="px-6 py-20 text-center">
        <p className="font-semibold text-emerald-600">SIMPLE PRICING</p>
        <h2 className="mt-3 text-3xl font-extrabold">One simple plan. Less payment chasing.</h2>
        <div className="mx-auto mt-8 max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
          <p className="font-semibold text-slate-500">Bill Chaser Pro</p>
          <p className="mt-4 text-5xl font-extrabold">$9<span className="text-lg font-medium text-slate-500"> / month</span></p>
          <p className="mt-3 text-slate-500">Or $89 per year</p>
          <p className="mt-6 text-sm text-slate-600">
            Planned pricing. Payments and subscriptions are not active yet.
          </p>
          <Link href="/signup" className="mt-6 inline-block rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700">
            Get started
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 Bill Chaser. Stop chasing payments. Start getting paid.
      </footer>
    </main>
  );
}
