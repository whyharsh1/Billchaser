"use client";

import BrandMark from "./components/BrandMark";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const sampleInvoices = [
  { id: "INV-2048", client: "ABC Technologies", amount: "$2,400", due: "9 days overdue", status: "Needs follow-up", tone: "rose", initials: "AT" },
  { id: "INV-2051", client: "Bright Media", amount: "$1,800", due: "Promise: Friday", status: "Promise to pay", tone: "amber", initials: "BM" },
  { id: "INV-2056", client: "Nova Digital", amount: "$950", due: "Due tomorrow", status: "Scheduled", tone: "blue", initials: "ND" },
];

const useCases = [
  {
    number: "01",
    eyebrow: "INVOICE CAPTURE",
    title: "From sent invoice to tracked receivable.",
    description: "Upload a PDF invoice or enter details once. Review extracted fields, then track the receivable in your workspace.",
    kind: "capture",
  },
  {
    number: "02",
    eyebrow: "INTELLIGENT COLLECTIONS",
    title: "Every follow-up knows the context.",
    description: "Set a consistent follow-up schedule, customise email templates and track payment activity.",
    kind: "collections",
  },
  {
    number: "03",
    eyebrow: "PAYMENT INTELLIGENCE",
    title: "See when your money is really likely to arrive.",
    description: "Track payment behaviour, record promises and build a more realistic view of expected cash collections.",
    kind: "forecast",
  },
];

function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="BillChaser home">
      <span className="bc-brand-mark"><BrandMark size="sm" /></span>
      <span className={`text-[21px] font-semibold tracking-[-0.045em] ${dark ? "text-[#0b0b0f]" : "text-white"}`}>
        BillChaser<span className={dark ? "text-[#1b48e8]" : "text-[#c7d3ff]"}>.</span>
      </span>
    </Link>
  );
}

function GrassHills({ shift }: { shift: number }) {
  return (
    <svg
      className="bc-grass-art"
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="Illustrated rolling green hills with small pink flowers"
      style={{ transform: `translate3d(${shift}px, 0, 0)` }}
    >
      <defs>
        <linearGradient id="bc-hill-a" x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor="#a6d968" />
          <stop offset="1" stopColor="#4e9a43" />
        </linearGradient>
        <linearGradient id="bc-hill-b" x1="0" y1="0" x2="0.1" y2="1">
          <stop offset="0" stopColor="#83c95a" />
          <stop offset="1" stopColor="#286f42" />
        </linearGradient>
        <linearGradient id="bc-hill-c" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b6e676" />
          <stop offset="1" stopColor="#397b3e" />
        </linearGradient>
      </defs>
      <path d="M0 151 C165 65 270 88 408 152 C570 227 690 73 833 91 C1010 113 1112 225 1260 168 C1338 137 1398 119 1440 126 L1440 360 L0 360Z" fill="url(#bc-hill-a)" />
      <path d="M0 215 C140 176 255 190 370 221 C526 263 671 153 812 184 C971 217 1056 286 1210 231 C1316 193 1387 190 1440 206 L1440 360 L0 360Z" fill="url(#bc-hill-b)" />
      <path d="M0 275 C155 232 271 251 399 274 C586 309 690 239 833 248 C1014 260 1103 328 1260 282 C1332 261 1390 260 1440 272 L1440 360 L0 360Z" fill="url(#bc-hill-c)" />
      {Array.from({ length: 32 }, (_, i) => {
        const x = (i * 137 + 36) % 1440;
        const y = 105 + ((i * 47) % 150);
        const size = 2.5 + (i % 4);
        return (
          <g key={i} className="bc-flower">
            <path d={`M${x} ${y + 25} q ${(i % 2 ? 1 : -1) * 5} -15 0 -29`} stroke="#c2e883" strokeWidth="2" fill="none" />
            <circle cx={x} cy={y} r={size} fill="#ffd5e4" />
            <circle cx={x - size * 1.2} cy={y + 2} r={size * .72} fill="#f6a8cb" />
            <circle cx={x + size * 1.2} cy={y + 2} r={size * .72} fill="#f6a8cb" />
            <circle cx={x} cy={y} r={size * .45} fill="#ffe9a6" />
          </g>
        );
      })}
    </svg>
  );
}

function DashboardPreview() {
  return (
    <div className="bc-dashboard">
      <aside className="bc-dashboard-sidebar">
        <div className="mb-8 flex items-center gap-2">
          <span className="bc-sidebar-logo"><BrandMark size="sm" /></span>
          <span className="text-[15px] font-semibold tracking-tight text-[#101322]">BillChaser</span>
        </div>
        <div className="bc-search"><span>⌕</span> Search anything… <kbd>⌘ K</kbd></div>
        <p className="bc-side-label">WORKSPACE</p>
        {[
          ["◫", "Overview", true],
          ["▤", "Invoices", false],
          ["◎", "Customers", false],
          ["↗", "Collections", false],
          ["✧", "Payment Activity", false],
          ["⌁", "Forecast", false],
        ].map(([icon, label, active]) => (
          <div key={String(label)} className={`bc-side-link ${active ? "is-active" : ""}`}>
            <span>{icon}</span>{label}
          </div>
        ))}
        <div className="mt-auto rounded-xl bg-[#f0f3ff] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#6b78a7]">Reminder activity</p>
          <p className="mt-1 text-xs font-semibold text-[#18265d]">Your collections are on track.</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#d9e0ff]"><div className="h-full w-[72%] rounded-full bg-[#5272ed]" /></div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="bc-dashboard-top">
          <div className="text-[11px] text-[#858a9b]">Workspace <span className="px-2">/</span><strong className="font-semibold text-[#282d3c]">Overview</strong></div>
          <div className="flex items-center gap-2">
            <span className="bc-top-pill">✧ Payment overview</span>
            <span className="bc-avatar">HC</span>
          </div>
        </div>
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[.16em] text-[#8990a2]">Tuesday, December 16</p>
              <h3 className="mt-1 text-[25px] font-semibold tracking-[-.045em] text-[#171c2c]">Good morning, Alex.</h3>
              <p className="mt-1 text-xs text-[#858b9b]">Here is what needs your attention today.</p>
            </div>
            <span className="rounded-full border border-[#e7eaf2] bg-white px-3 py-2 text-[10px] font-medium text-[#636b7e]">Last updated just now ↻</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
            {[
              ["Outstanding", "$48,250", "+8.4%", "neutral"],
              ["Overdue", "$12,800", "6 invoices", "rose"],
              ["Collected", "$32,600", "This month", "green"],
              ["Expected · 7 days", "$8,450", "Based on history", "blue"],
            ].map(([label, value, note, tone]) => (
              <div key={label} className="bc-metric">
                <p className="text-[10px] text-[#8990a0]">{label}</p>
                <p className={`mt-2 text-[21px] font-semibold tracking-[-.045em] ${tone === "rose" ? "text-[#d45a62]" : tone === "green" ? "text-[#26835a]" : tone === "blue" ? "text-[#4265cf]" : "text-[#181d2b]"}`}>{value}</p>
                <p className="mt-1 text-[9px] text-[#9a9faf]">{note}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_.9fr]">
            <div className="bc-table-card">
              <div className="flex items-center justify-between border-b border-[#edf0f5] px-4 py-3">
                <div><p className="text-xs font-semibold text-[#23283a]">Flexible reminder timing</p><p className="mt-0.5 text-[9px] text-[#9197a6]">Recommended next actions</p></div>
                <span className="rounded-full bg-[#fff4e9] px-2.5 py-1 text-[9px] font-semibold text-[#b36d2c]">3 to review</span>
              </div>
              <div className="divide-y divide-[#eff1f5]">
                {sampleInvoices.map((invoice) => (
                  <div key={invoice.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="bc-initials">{invoice.initials}</span>
                      <div className="min-w-0"><p className="truncate text-[10px] font-semibold text-[#303548]">{invoice.client}</p><p className="mt-0.5 text-[9px] text-[#9298a7]">{invoice.id} · {invoice.due}</p></div>
                    </div>
                    <div className="text-right"><p className="text-[10px] font-semibold text-[#282e40]">{invoice.amount}</p><span className={`bc-status tone-${invoice.tone}`}>{invoice.status}</span></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bc-insight-card">
              <div className="flex items-center gap-2"><span className="bc-sparkle">✧</span><p className="text-[11px] font-semibold text-[#20294c]">Today's collection brief</p></div>
              <p className="mt-3 text-[17px] font-semibold leading-[1.25] tracking-[-.035em] text-[#1d2850]">A good day to follow up on $4,200.</p>
              <p className="mt-2 text-[10px] leading-5 text-[#647094]">Two invoices are overdue and one customer has not confirmed their payment date.</p>
              <div className="mt-4 rounded-lg border border-[#dce4ff] bg-white/70 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-[#7887ba]">Suggested next step</p>
                <p className="mt-1 text-[10px] font-medium text-[#293864]">Review the draft for ABC Technologies.</p>
              </div>
              <span className="mt-4 inline-flex text-[10px] font-semibold text-[#3e5ec4]">Open collections inbox →</span>
            </div>
          </div>
          <p className="mt-4 text-center text-[9px] text-[#a4a9b5]">Illustrative product preview · Sample figures, not live account data</p>
        </div>
      </div>
    </div>
  );
}

function UseCaseScene({ kind }: { kind: string }) {
  if (kind === "capture") {
    return (
      <div className="bc-scene bc-scene-capture">
        <div className="bc-file-card"><span className="bc-file-icon">PDF</span><div><b>Invoice_2048.pdf</b><small>Forwarded from Gmail</small></div><span className="bc-check">✓</span></div>
        <div className="bc-scan-line" />
        <div className="bc-extract-card"><span className="bc-extract-kicker">PDF DETAILS</span><div className="bc-extract-grid"><span>Customer</span><b>ABC Technologies</b><span>Amount</span><b>$2,400.00</b><span>Due date</span><b>Dec 7, 2026</b></div></div>
      </div>
    );
  }
  if (kind === "collections") {
    return (
      <div className="bc-scene bc-scene-collections">
        <div className="bc-flow-step"><span className="bc-flow-dot dot-purple">✧</span><div><b>Read customer reply</b><small>"We'll pay this Friday."</small></div></div>
        <div className="bc-flow-connector" />
        <div className="bc-flow-step"><span className="bc-flow-dot dot-orange">Ⅱ</span><div><b>Pause invoice reminders</b><small>Promise to pay · Follow-up Friday</small></div><span className="bc-mini-tag">Paused</span></div>
        <div className="bc-flow-connector" />
        <div className="bc-flow-step"><span className="bc-flow-dot dot-green">✓</span><div><b>Draft a thoughtful reply</b><small>Ready for your approval</small></div></div>
      </div>
    );
  }
  return (
    <div className="bc-scene bc-scene-forecast">
      <div className="flex items-center justify-between"><div><small>EXPECTED COLLECTIONS</small><strong>$18,420</strong></div><span className="bc-forecast-badge">Next 30 days</span></div>
      <svg viewBox="0 0 440 150" preserveAspectRatio="none" aria-label="Illustrative expected collections trend">
        <defs><linearGradient id="bc-forecast-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fdcba" stopOpacity=".32"/><stop offset="1" stopColor="#9fdcba" stopOpacity="0"/></linearGradient></defs>
        <path d="M0 123 C46 115 56 89 100 97 S155 113 190 72 S255 80 290 50 S350 67 440 15 L440 150 L0 150Z" fill="url(#bc-forecast-fill)"/>
        <path d="M0 123 C46 115 56 89 100 97 S155 113 190 72 S255 80 290 50 S350 67 440 15" fill="none" stroke="#a7e8c5" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="290" cy="50" r="6" fill="#fff5d3" stroke="#fff" strokeWidth="3"/>
        <path d="M290 58 V150" stroke="#d4e8ff" strokeDasharray="4 6" opacity=".55"/>
      </svg>
      <div className="bc-forecast-days"><span>Dec 16</span><span>Dec 23</span><span>Dec 30</span><span>Jan 6</span></div>
    </div>
  );
}

export default function Home() {
  const [cookieVisible, setCookieVisible] = useState(true);
  const [grassShift, setGrassShift] = useState(0);
  const [activePrompt, setActivePrompt] = useState("Who owes me money over 15 days?");

  useEffect(() => {
    if (window.localStorage.getItem("billchaser_cookie_choice")) setCookieVisible(false);
  }, []);

  const prompts = useMemo(() => [
    "Who owes me money over 15 days?",
    "Which clients consistently pay late?",
    "Draft a gentle nudge for Bright Media.",
  ], []);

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

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#0b0b0f]">
      <section
        className="bc-hero relative isolate overflow-hidden"
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setGrassShift(Math.max(-14, Math.min(14, ((event.clientX - rect.left) / rect.width - .5) * 28)));
        }}
      >
        <div className="bc-hero-glow" />
        <header className="bc-nav relative z-30 mx-auto flex max-w-[1500px] items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="hidden items-center gap-8 text-[11px] font-medium uppercase tracking-[.1em] text-white/75 lg:flex">
            <a href="#product" className="transition hover:text-white">Product</a>
            <a href="#use-cases" className="transition hover:text-white">Use cases</a>
            <a href="#solutions" className="transition hover:text-white">Solutions</a>
            <a href="#pricing" className="transition hover:text-white">Pricing</a>
            <a href="#resources" className="transition hover:text-white">Resources</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="bc-nav-login">Login</Link>
            <Link href="/signup" className="bc-nav-cta">Get started <span>↗</span></Link>
          </div>
        </header>

        <div className="bc-hero-copy relative z-10 mx-auto max-w-5xl px-5 text-center">
          <div className="bc-hero-badge"><span>✧</span> AUTOMATED INVOICE REMINDERS</div>
          <h1 className="bc-display mt-7 text-[clamp(3.5rem,6.3vw,6.4rem)] leading-[.96] text-white">
            Get paid faster.<br/><em>Without chasing</em> every invoice.
          </h1>
          <p className="mx-auto mt-6 max-w-[660px] text-[15px] leading-7 text-white/85 sm:text-[17px]">
            BillChaser tracks every receivable, sends scheduled email reminders and tracks payment activity — so you can focus on running your business.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="bc-hero-primary">Start your 7-day free trial <span>↗</span></Link>
            <a href="#product" className="bc-hero-secondary"><span>▷</span> Explore the product</a>
          </div>
          <p className="mt-5 text-[11px] text-white/70">Email-first follow-ups · Human approval for AI-suggested messages · Multi-currency support</p>
        </div>

        <div id="product" className="bc-dashboard-stage relative z-10 mx-auto max-w-[1180px] px-4 sm:px-7">
          <div className="bc-dashboard-float"><DashboardPreview /></div>
        </div>
        <div className="bc-grass-wrap" aria-hidden="true"><GrassHills shift={grassShift}/></div>
        <div className="bc-trust-row relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-12 gap-y-3 px-5 text-white/90">
          <span>Built for service businesses</span><b>Northstar</b><b>orbitly</b><b>Clovr</b><b>Brightlane</b><b>Forma</b>
        </div>
      </section>

      <section id="use-cases" className="bc-section mx-auto max-w-[1440px] px-5 sm:px-9 lg:px-[4.5rem]">
        <div className="bc-section-tag"><span>✧</span> USE CASES</div>
        <div className="mt-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <h2 className="bc-display max-w-[680px] text-[clamp(3rem,5.2vw,5.5rem)] leading-[.96]">One intelligent flow.<br/>Every receivable in view.</h2>
          <p className="max-w-[420px] pb-2 text-[15px] leading-7 text-[#6b6d78]">From invoice capture to payment confirmation, BillChaser brings the entire collection journey into one clear workspace.</p>
        </div>
        <div className="mt-12 grid gap-5 lg:grid-cols-[.88fr_1.12fr]">
          {useCases.slice(0, 2).map((item) => (
            <article key={item.number} className="bc-use-card group">
              <div className="bc-card-decoration" />
              <div className="bc-card-scene"><UseCaseScene kind={item.kind}/></div>
              <div className="bc-card-copy"><p>{item.number} / {item.eyebrow}</p><h3>{item.title}</h3><span>{item.description}</span></div>
            </article>
          ))}
        </div>
        <div className="mt-5">
          {useCases.slice(2).map((item) => (
            <article key={item.number} className="bc-use-card bc-use-card-wide group">
              <div className="bc-card-decoration" />
              <div className="bc-card-copy"><p>{item.number} / {item.eyebrow}</p><h3>{item.title}</h3><span>{item.description}</span></div>
              <div className="bc-card-scene"><UseCaseScene kind={item.kind}/></div>
            </article>
          ))}
        </div>
      </section>

      <section id="solutions" className="bc-ledger-section px-5 py-20 sm:px-9">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
          <div>
            <div className="bc-section-tag bc-section-tag-dark"><span>✧</span> ASK YOUR LEDGER</div>
            <h2 className="bc-display mt-7 text-[clamp(3.2rem,5vw,5.3rem)] leading-[.96] text-white">Your receivables,<br/><em>in plain English.</em></h2>
            <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/65">Choose when reminders go out, customise the email templates and review delivery activity. BillChaser keeps follow-ups consistent with the schedule you set.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <span className="bc-ledger-feature">Custom email templates</span><span className="bc-ledger-feature">Flexible reminder timing</span><span className="bc-ledger-feature">Email delivery tracking</span>
            </div>
          </div>
          <div className="bc-ledger-panel">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div className="flex items-center gap-2"><span className="bc-ledger-spark">✧</span><b className="text-sm text-white">Payment Activity</b></div><span className="text-[10px] text-white/35">ILLUSTRATIVE PREVIEW</span></div>
            <div className="p-5 sm:p-7">
              <p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#aab9ff]">Choose a reminder rule</p>
              <div className="mt-3 flex flex-wrap gap-2">{prompts.map((prompt) => <button key={prompt} type="button" onClick={() => setActivePrompt(prompt)} className={`bc-prompt-chip ${activePrompt === prompt ? "is-selected" : ""}`}>{prompt}</button>)}</div>
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.06] px-4 py-3.5"><span className="text-[#9eafff]">⌕</span><span className="flex-1 text-sm text-white/75">{activePrompt}</span><span className="text-xs text-white/35">↵</span></div>
              <div className="mt-5 rounded-xl border border-[#8ca2ff]/20 bg-[#243a87]/35 p-4">
                <div className="flex items-center gap-2"><span className="bc-ledger-spark">✧</span><span className="text-xs font-semibold text-white">Reminder schedule</span></div>
                <p className="mt-3 text-sm leading-6 text-white/80">Set pre-due, due-date and overdue reminders for your invoices. You can review and change every rule in Reminder Settings.</p>
                <div className="mt-4 flex items-center gap-2 text-[10px] text-[#b8c7ff]"><span>◇</span> Reminder rules use your saved invoice and customer records.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bc-capabilities mx-auto max-w-[1440px] px-5 py-20 sm:px-9 lg:px-[4.5rem]">
        <div className="max-w-2xl"><p className="bc-overline">THE COLLECTION WORKSPACE</p><h2 className="bc-display mt-5 text-[clamp(3rem,4.8vw,5rem)] leading-[.98]">Less admin. More control.</h2></div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["↗", "Scheduled email reminders", "Schedule reminders before, on and after invoice due dates, using your preferred delivery time and timezone."],
            ["Ⅱ", "Custom email templates", "Edit the subject and message for each reminder stage so your emails sound like your business."],
            ["◷", "Invoice and customer records", "Keep invoice details, customer contact information and due dates organised in one workspace."],
            ["⌁", "Manual and partial payment tracking", "Record payments received and see the outstanding balance, including partial payments."],
            ["▣", "Razorpay payment links", "Connect your own Razorpay account, create invoice payment links and reconcile captured payments from verified webhooks."],
            ["↗", "Email activity tracking", "Review sent, delivered, delayed, bounced and other email events in one place."],
          ].map(([icon, title, description]) => (
            <article key={title} className="bc-capability-card"><span>{icon}</span><h3>{title}</h3><p>{description}</p></article>
          ))}
        </div>
        <p className="mt-5 text-xs text-[#8a8d99]">Razorpay is the first supported invoice-payment gateway in this release. Additional payment providers and advanced AI automation are planned for later.</p>
      </section>

      <section id="pricing" className="bc-pricing-section px-5 py-20 sm:px-9">
        <div className="mx-auto max-w-5xl">
          <div className="text-center"><p className="bc-overline">SIMPLE PRICING</p><h2 className="bc-display mt-4 text-[clamp(3rem,4.8vw,5rem)] leading-none">Clear plans. Clearer cash flow.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-[#777d8d]">Start with a 7-day free trial, then choose the plan that suits your business.</p></div>
          <div className="mt-11 grid gap-5 md:grid-cols-2">
            <article className="bc-price-card"><p className="text-sm font-semibold text-[#606a83]">Monthly</p><div className="mt-4"><strong>$9</strong><span>/ month</span></div><p className="mt-3 text-sm text-[#7b8190]">For teams getting started with smarter collections.</p><ul><li>Invoice and customer management</li><li>Scheduled email follow-ups</li><li>Receivables overview</li><li>Multi-currency invoices</li></ul><Link href="/billing?plan=monthly" className="bc-price-button">Choose monthly</Link></article>
            <article className="bc-price-card is-featured"><span className="bc-best-value">BEST VALUE</span><p className="text-sm font-semibold text-[#4961b7]">Annual</p><div className="mt-4"><strong>$89</strong><span>/ year</span></div><p className="mt-3 text-sm text-[#6c7694]">One simple payment for a full year.</p><ul><li>Everything in the monthly plan</li><li>12 months of access</li><li>Save $19 versus monthly billing</li><li>One annual renewal</li></ul><Link href="/billing?plan=annual" className="bc-price-button is-primary">Choose annual <span>↗</span></Link></article>
          </div>
          <p className="mt-6 text-center text-xs leading-5 text-[#8a8f9d]">The 7-day free trial is available once per account. A payment method is required at checkout; your selected subscription renews after the trial unless cancelled before it ends. Prices and AI usage limits should be reviewed before enabling paid AI features.</p>
        </div>
      </section>

      <section id="resources" className="bc-final-cta px-5 py-20 text-center">
        <div className="mx-auto max-w-3xl"><p className="bc-overline text-white/65">TAKE CONTROL OF YOUR RECEIVABLES</p><h2 className="bc-display mt-5 text-[clamp(3.2rem,5.5vw,5.8rem)] leading-[.96] text-white">Give every invoice<br/>a smarter next step.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/75">Bring your invoices, follow-ups and payment conversations into one calmer workflow.</p><Link href="/signup" className="bc-hero-primary mt-8">Start your free trial <span>↗</span></Link></div>
      </section>

      <footer className="bc-footer px-5 py-8 sm:px-9">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row"><Brand dark/><p className="text-xs text-[#858b99]">© 2026 BillChaser. All rights reserved.</p><div className="flex gap-5 text-xs text-[#626a7a]"><Link href="/login" className="hover:text-[#1b48e8]">Login</Link><Link href="/signup" className="hover:text-[#1b48e8]">Sign up</Link><button type="button" onClick={openCookieSettings} className="hover:text-[#1b48e8]">Cookie settings</button></div></div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-[#9297a2]"><a href="https://x.com/whyharshh" target="_blank" rel="noopener noreferrer" className="hover:text-[#1b48e8]">X: @whyharshh</a><a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Sponsorship%20Opportunity" target="_blank" rel="noopener noreferrer" className="hover:text-[#1b48e8]">Sponsorship</a><a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Inquiry" target="_blank" rel="noopener noreferrer" className="hover:text-[#1b48e8]">Contact founder</a><a href="https://indieship.app/products/billchaser" target="_blank" rel="noopener noreferrer" className="hover:text-[#1b48e8]">Featured on IndieShip ↗</a></div>
      </footer>

      {cookieVisible && <div className="bc-cookie-banner"><p>We use essential cookies to keep you signed in and remember your preferences. <a href="#resources">Cookie policy</a>.</p><div><button onClick={() => chooseCookiePreference("essential")}>Essential only</button><button onClick={() => chooseCookiePreference("essential")}>Reject optional</button><button onClick={() => chooseCookiePreference("accepted")}>Accept all</button></div></div>}
    </main>
  );
}
