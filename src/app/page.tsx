
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReachCounter from "./components/ReachCounter";
import SponsorSlots from "./components/SponsorSlots";

const invoices = [
  { id: "INV-1042", client: "Acme Corp", email: "billing@acme.com", amount: "$4,250.00", due: "Nov 15, 2026", status: "Overdue", initials: "MP", assigned: "Maya Patel" },
  { id: "INV-1043", client: "Bright Media", email: "finance@bright.com", amount: "$2,800.00", due: "Nov 28, 2026", status: "Follow-up", initials: "SC", assigned: "Sam Carter" },
  { id: "INV-1044", client: "Nova Consulting", email: "accounts@nova.com", amount: "$1,250.00", due: "Nov 10, 2026", status: "Paid", initials: "LF", assigned: "Leo Fischer" },
  { id: "INV-1045", client: "Pioneer Labs", email: "hello@pioneer.com", amount: "$5,600.00", due: "Dec 02, 2026", status: "Scheduled", initials: "AS", assigned: "Ana Souza" },
  { id: "INV-1046", client: "Vertex Solutions", email: "accounts@vertex.com", amount: "$3,900.00", due: "Dec 05, 2026", status: "Follow-up", initials: "KM", assigned: "Kenji Mori" },
];

const navigation = [
  ["⌂", "Home"],
  ["▤", "Invoices"],
  ["♧", "Clients"],
  ["✉", "Reminders"],
  ["◷", "Schedules"],
  ["▥", "Reports"],
  ["◉", "Activity"],
  ["✓", "Setup guide"],
];

function Brand({ large = false }: { large?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className={`flex items-center justify-center rounded-xl bg-violet-600 font-black text-white shadow-lg shadow-violet-950/40 ${large ? "h-10 w-10 text-2xl" : "h-9 w-9 text-xl"}`}>
        B
      </span>
      <span className={`font-bold tracking-tight text-white ${large ? "text-2xl" : "text-lg"}`}>
        BillChaser<span className="text-violet-400">.</span>
      </span>
    </Link>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("All invoices");
  const [cookieVisible, setCookieVisible] = useState(true);

  useEffect(() => {
    const savedChoice = window.localStorage.getItem("billchaser_cookie_choice");
    if (savedChoice) setCookieVisible(false);
  }, []);

  function chooseCookiePreference(choice: "accepted" | "essential") {
    window.localStorage.setItem("billchaser_cookie_choice", choice);
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(false);
  }

  function openCookieSettings() {
    window.localStorage.removeItem("billchaser_cookie_choice");
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(true);
  }

  const tabs = ["All invoices", "Overdue", "Scheduled"];

  const visibleInvoices = invoices.filter((invoice) => {
    if (activeTab === "Overdue") return invoice.status === "Overdue";
    if (activeTab === "Scheduled") return invoice.status === "Scheduled";
    return true;
  });

  return (
    <main className="min-h-screen overflow-hidden bg-[#0b061b] text-white">

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#100827]">

        {/* DEEP PURPLE BACKGROUND */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_5%,#351078_0%,#1c0b4d_42%,#100827_100%)]" />
          <div className="absolute -left-40 top-20 h-[500px] w-[650px] rounded-full bg-[#5221a5]/30 blur-[150px]" />
          <div className="absolute -right-40 top-0 h-[550px] w-[600px] rounded-full bg-[#5422a4]/25 blur-[150px]" />
        </div>

        {/* NAVIGATION */}
        <header className="relative z-30 border-b border-white/10">
          <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-5 lg:px-12">
            <Brand large />

            <nav className="hidden items-center gap-10 text-sm font-medium text-white/75 md:flex">
              <a href="#product" className="transition hover:text-white">Product</a>
              <a href="#how-it-works" className="transition hover:text-white">How it works</a>
              <a href="#sponsors" className="transition hover:text-white">Sponsors</a>
              <a href="#about" className="transition hover:text-white">About</a>
            </nav>

            <div className="flex items-center gap-3">
              <div className="hidden lg:block"><ReachCounter /></div>
              <Link href="/login" className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold transition hover:bg-white/10">
                Log in
              </Link>
              <Link href="/signup" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#180c35] shadow-lg transition hover:bg-violet-100">
                Use BillChaser free <span className="ml-1">→</span>
              </Link>
            </div>
          </div>
        </header>

        {/* SPONSOR DISPLAY STRIP */}
        <div className="relative z-20 border-b border-white/10 bg-[#090515]/75">
          <div className="mx-auto max-w-[1500px] px-6 py-5 lg:px-12">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/65">Supported by</p>
              <a href="#sponsors" className="text-xs font-semibold text-violet-200/80 transition hover:text-white">Become a sponsor →</a>
            </div>
            <SponsorSlots />
          </div>
        </div>

        {/* HERO CONTENT */}
        <div className="relative mx-auto grid max-w-[1500px] items-center gap-10 px-6 pb-28 pt-24 md:grid-cols-[1.2fr_0.8fr] lg:px-12 lg:pb-36 lg:pt-28">

          <div>
            <div className="mb-6 flex justify-start lg:hidden"><ReachCounter /></div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.07] px-4 py-2 text-xs font-medium text-violet-100 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-violet-300 shadow-[0_0_12px_#c4b5fd]" />
              Intelligent invoice follow-ups
            </div>

            <h1 className="max-w-[850px] text-5xl font-semibold leading-[1.04] tracking-[-0.06em] sm:text-6xl lg:text-[76px]">
              The operating layer for invoice follow-ups and payment tracking.
            </h1>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="rounded-lg bg-white px-6 py-3.5 text-sm font-bold text-[#180c35] shadow-xl transition hover:-translate-y-0.5 hover:bg-violet-100">
                Start for free <span className="ml-2">→</span>
              </Link>
              <a href="#how-it-works" className="rounded-lg border border-white/20 bg-white/[0.07] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-white/15">
                How it works
              </a>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-xs text-violet-100/75">
              <span>✓ Easy invoice tracking</span>
              <span>✓ Automated reminders</span>
              <span>✓ Global businesses</span>
              <span>✓ Free to use</span>
            </div>
          </div>

          <div className="max-w-xl md:justify-self-end md:pl-8">
            <p className="text-base leading-7 text-violet-100/85 sm:text-lg">
              Send timely payment reminders, track overdue invoices, and follow up with clients automatically without manual spreadsheets.
            </p>

            <div className="mt-9 h-px w-full bg-white/15" />

            <div className="mt-6 grid grid-cols-2 gap-8">
              <div>
                <p className="text-3xl font-semibold tracking-tight">01</p>
                <p className="mt-2 text-sm text-violet-100/65">Create invoices</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tracking-tight">02</p>
                <p className="mt-2 text-sm text-violet-100/65">Automate follow-ups</p>
              </div>
            </div>
          </div>
        </div>

        {/* DASHBOARD PREVIEW AND SURROUNDING GLOW */}
        <div id="product" className="relative z-10 isolate mx-auto -mt-4 max-w-[1450px] px-4 pb-16 sm:px-8 lg:-mt-4 lg:px-12">

          {/* LARGE LAVENDER-WHITE GLOW ABOVE DASHBOARD */}
          <div className="pointer-events-none absolute -left-[180px] -right-[180px] -top-[260px] z-0 h-[650px] rounded-[50%] bg-[radial-gradient(ellipse_at_50%_50%,rgba(245,230,255,0.95)_0%,rgba(216,180,254,0.72)_25%,rgba(168,85,247,0.38)_48%,transparent_73%)] blur-[100px]" />

          {/* LEFT SIDE GLOW */}
          <div className="pointer-events-none absolute -left-[220px] top-[-100px] z-0 h-[650px] w-[500px] rounded-full bg-[#b66cff]/45 blur-[145px]" />

          {/* RIGHT SIDE GLOW */}
          <div className="pointer-events-none absolute -right-[220px] top-[-100px] z-0 h-[650px] w-[500px] rounded-full bg-[#b66cff]/45 blur-[145px]" />

          {/* LOWER PURPLE LIGHT */}
          <div className="pointer-events-none absolute bottom-[-180px] left-1/2 z-0 h-[450px] w-[1000px] -translate-x-1/2 rounded-full bg-[#9333ea]/35 blur-[150px]" />

          {/* DASHBOARD CARD */}
          <div className="relative z-10 overflow-hidden rounded-2xl border border-violet-200/20 bg-[#0d0b18] shadow-[0_0_100px_rgba(196,160,255,0.22)]">

            <div className="flex min-h-[560px]">

              {/* SIDEBAR */}
              <aside className="hidden w-[230px] shrink-0 border-r border-white/[0.08] bg-[#11101d] p-5 md:block">
                <div className="border-b border-white/[0.08] pb-7">
                  <Brand />
                </div>

                <p className="mb-3 mt-8 px-3 text-[10px] font-bold tracking-[0.18em] text-white/35">MENU</p>

                <div className="space-y-1">
                  {navigation.map(([icon, label]) => (
                    <div
                      key={label}
                      className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
                        label === "Clients"
                          ? "bg-violet-500/20 font-semibold text-violet-200"
                          : "text-white/55"
                      }`}
                    >
                      <span className="w-5 text-center text-base">{icon}</span>
                      {label}
                    </div>
                  ))}
                </div>

                <p className="mb-3 mt-10 px-3 text-[10px] font-bold tracking-[0.18em] text-white/35">OTHER</p>
                <div className="space-y-1 text-sm text-white/55">
                  <div className="rounded-lg px-3 py-3">?　Help</div>
                  <div className="rounded-lg px-3 py-3">⚙　Settings</div>
                </div>
              </aside>

              {/* DASHBOARD MAIN AREA */}
              <div className="min-w-0 flex-1">

                {/* TOP BAR */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-7">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-200">A</span>
                    <span className="text-white/50">Acme Finance</span>
                    <span className="text-white/25">›</span>
                    <span className="font-medium">Invoices</span>
                  </div>
                  <div className="flex gap-2">
                    <button className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-white/70 sm:block">
                      ⇄ Connect accounting
                    </button>
                    <Link href="/invoices/new" className="rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-violet-950/40 transition hover:bg-violet-500">
                      + New invoice
                    </Link>
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-white/40">Workspace / Invoices</p>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight">Your invoices</h2>
                    </div>
                    <span className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55">
                      November 2026⌄
                    </span>
                  </div>

                  {/* METRIC CARDS */}
                  <div className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {[
                      ["Total invoiced", "$12,480", "↗ 12.5%", "text-white"],
                      ["Collected", "$8,320", "↗ 8.2%", "text-emerald-300"],
                      ["Outstanding", "$3,890", "Needs follow-up", "text-violet-300"],
                      ["Overdue", "$1,270", "3 invoices", "text-rose-300"],
                    ].map(([label, amount, note, color]) => (
                      <div key={label} className="rounded-xl border border-white/[0.09] bg-[#191725] p-4">
                        <p className="text-xs text-white/45">{label}</p>
                        <p className={`mt-3 text-xl font-semibold ${color}`}>{amount}</p>
                        <p className="mt-2 text-[11px] text-white/35">{note}</p>
                      </div>
                    ))}
                  </div>

                  {/* INVOICE TABLE */}
                  <div className="mt-8 overflow-hidden rounded-xl border border-white/[0.09]">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] p-4">
                      <div className="flex flex-wrap gap-2">
                        {tabs.map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                              activeTab === tab
                                ? "bg-violet-500/20 text-violet-200"
                                : "text-white/45 hover:bg-white/5 hover:text-white"
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs text-white/35">{visibleInvoices.length} invoices</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] p-4">
                      <div className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-[#111018] px-3 py-2.5 text-xs text-white/35">
                        ⌕　Search by client, invoice ID...
                      </div>
                      <button className="rounded-lg border border-white/10 px-3 py-2.5 text-xs text-white/65">☷ Filter</button>
                      <button className="rounded-lg border border-white/10 px-3 py-2.5 text-xs text-white/65">↕ Sort</button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left text-xs">
                        <thead className="bg-white/[0.025] text-white/40">
                          <tr>
                            {["Invoice", "Client", "Amount", "Due date", "Status", "Assigned to"].map((heading) => (
                              <th key={heading} className="px-4 py-4 font-medium">{heading}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {visibleInvoices.map((invoice) => (
                            <tr key={invoice.id} className="border-t border-white/[0.07] transition hover:bg-white/[0.025]">
                              <td className="px-4 py-5 font-semibold text-white/85">{invoice.id}</td>
                              <td className="px-4 py-5">
                                <p className="font-medium text-white/85">{invoice.client}</p>
                                <p className="mt-1 text-[10px] text-white/35">{invoice.email}</p>
                              </td>
                              <td className="px-4 py-5 font-semibold text-white/85">{invoice.amount}</td>
                              <td className="px-4 py-5 text-white/50">{invoice.due}</td>
                              <td className="px-4 py-5">
                                <span className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                                  invoice.status === "Overdue"
                                    ? "bg-rose-500/15 text-rose-300"
                                    : invoice.status === "Paid"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : invoice.status === "Follow-up"
                                    ? "bg-violet-500/20 text-violet-200"
                                    : "bg-blue-500/15 text-blue-300"
                                }`}>
                                  {invoice.status}
                                </span>
                              </td>
                              <td className="px-4 py-5">
                                <div className="flex items-center gap-2 text-white/65">
                                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-500/20 text-[10px] font-bold text-violet-200">
                                    {invoice.initials}
                                  </span>
                                  {invoice.assigned}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <p className="mt-4 text-center text-[10px] text-white/25">
                    Illustrative dashboard preview · Sample data only
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative bg-[#0b061b] px-6 py-28 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-400">HOW IT WORKS</p>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Less chasing. More doing.
            </h2>
            <p className="mt-5 leading-7 text-white/50">
              Keep your invoices organised and let BillChaser handle scheduled payment follow-ups.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              ["01", "Create invoices", "Add your customer details, invoice amount and payment due date."],
              ["02", "Set reminders", "Choose when BillChaser should send professional reminder emails."],
              ["03", "Track payments", "See paid, upcoming and overdue invoices in one workspace."],
            ].map(([number, title, description]) => (
              <div key={number} className="rounded-2xl border border-white/10 bg-[#151022] p-7 transition hover:-translate-y-1 hover:border-violet-500/40">
                <p className="text-sm font-semibold text-violet-400">{number}</p>
                <h3 className="mt-8 text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-white/45">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SPONSORSHIPS */}
      <section id="sponsors" className="border-t border-white/10 bg-[#100a20] px-6 py-24 lg:px-12">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-400">SUPPORTED BY SPONSORS</p>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">BillChaser is free to use.</h2>
            <p className="mt-5 leading-7 text-white/55">
              Invoice management and payment follow-ups should be accessible to every business.
              Relevant sponsors help us support the platform.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-fuchsia-300/25 bg-gradient-to-r from-violet-500/15 to-fuchsia-500/10 p-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-200">BECOME A BILLCHASER SPONSOR</p>
            <p className="mt-3 text-4xl font-semibold">$9 <span className="text-base font-medium text-white/55">/ month</span></p>
            <Link href="/sponsors" className="mt-6 inline-flex rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500">
              Become a sponsor →
            </Link>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section id="about" className="bg-[#0b061b] px-6 py-24 text-center">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Your time is worth more than chasing invoices.
          </h2>
          <p className="mt-5 leading-7 text-white/45">
            Let BillChaser make payment follow-ups a little easier. Free to use, supported by relevant sponsors.
          </p>
          <Link href="/signup" className="mt-8 inline-block rounded-xl bg-violet-600 px-8 py-4 font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:-translate-y-1 hover:bg-violet-500">
            Get started for free →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#080510] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Brand />
          <p className="text-xs text-white/30">© 2026 BillChaser. All rights reserved.</p>
          <div className="flex gap-5 text-xs text-white/45">
            <Link href="/login" className="hover:text-white">Login</Link>
            <Link href="/signup" className="hover:text-white">Sign up</Link>
            <button type="button" onClick={openCookieSettings} className="hover:text-white">Cookie settings</button>
          </div>
        </div>
      </footer>

      {/* COOKIE NOTICE */}
      {cookieVisible && (
        <div className="fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-24px)] max-w-4xl -translate-x-1/2 flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-[#f7f6f4] px-5 py-4 text-[#17151b] shadow-2xl sm:px-7">
          <p className="max-w-xl text-sm leading-6">
            We use cookies to keep you signed in and remember your theme. Anything else only if you say yes.{" "}
            <a href="#about" className="underline underline-offset-4">Cookie policy</a>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => chooseCookiePreference("essential")} className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-black/5">
              Essential only
            </button>
            <button onClick={() => chooseCookiePreference("essential")} className="rounded-lg bg-[#17151b] px-4 py-3 text-sm font-semibold text-white hover:bg-black/80">
              Reject optional
            </button>
            <button onClick={() => chooseCookiePreference("accepted")} className="rounded-lg bg-[#17151b] px-4 py-3 text-sm font-semibold text-white hover:bg-black/80">
              Accept all
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
