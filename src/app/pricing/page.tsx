import Link from "next/link";
import BrandMark from "../components/BrandMark";

const featureList = [
  "Invoice creation and management",
  "Customer and payment tracking",
  "Scheduled payment reminders",
  "Custom reminder email templates",
  "Email activity and delivery tracking",
  "Multi-currency support",
];

export default function PricingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#100827] px-5 py-10 text-white sm:px-8">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-[600px] w-[700px] rounded-full bg-violet-600/25 blur-[150px]" />
        <div className="absolute -right-40 top-20 h-[550px] w-[600px] rounded-full bg-fuchsia-600/20 blur-[150px]" />
      </div>

      <div className="relative mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark size="md" />
            <span className="text-2xl font-extrabold tracking-tight">
              BillChaser<span className="text-violet-300">.</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-sm">
            <Link href="/" className="rounded-xl border border-white/15 px-4 py-2.5 text-violet-100/80 transition hover:bg-white/10">Home</Link>
            <Link href="/login" className="rounded-xl border border-white/15 px-4 py-2.5 text-violet-100/80 transition hover:bg-white/10">Log in</Link>
            <Link href="/signup" className="rounded-xl bg-white px-4 py-2.5 font-bold text-[#180c35] transition hover:bg-violet-100">Create account</Link>
          </nav>
        </header>

        <section className="py-16 text-center sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-300">BILLCHASER PRICING</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Simple pricing. Less payment chasing.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-violet-100/65">
            Choose monthly flexibility or save with an annual subscription. Every plan includes the core BillChaser toolkit.
          </p>
        </section>

        <section className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          <article className="rounded-3xl border border-violet-300/20 bg-white/[0.045] p-7 sm:p-9">
            <p className="text-sm font-semibold text-violet-200">Monthly plan</p>
            <div className="mt-5 flex items-end gap-2">
              <span className="text-6xl font-semibold tracking-tight">$5</span>
              <span className="pb-2 text-sm text-violet-100/55">/ month</span>
            </div>
            <p className="mt-3 text-sm text-violet-100/55">Billed monthly.</p>
            <ul className="mt-8 space-y-3 text-sm text-violet-50/80">
              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2"><span className="text-violet-300">✓</span>{feature}</li>
              ))}
            </ul>
            <div className="mt-9 rounded-xl border border-violet-300/15 bg-violet-500/10 px-4 py-3 text-center text-sm font-semibold text-violet-100/75">
              Subscription checkout coming soon
            </div>
          </article>

          <article className="relative rounded-3xl border border-violet-400/50 bg-gradient-to-br from-violet-500/20 to-fuchsia-500/10 p-7 shadow-[0_0_55px_rgba(139,92,246,0.14)] sm:p-9">
            <span className="absolute right-6 top-6 rounded-full border border-violet-300/30 bg-violet-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-100">Best value</span>
            <p className="text-sm font-semibold text-violet-200">Annual plan</p>
            <div className="mt-5 flex items-end gap-2">
              <span className="text-6xl font-semibold tracking-tight">$50</span>
              <span className="pb-2 text-sm text-violet-100/55">/ year</span>
            </div>
            <p className="mt-3 text-sm text-violet-100/65">About $4.17 per month. Save $10 compared with monthly billing.</p>
            <ul className="mt-8 space-y-3 text-sm text-violet-50/85">
              {featureList.map((feature) => (
                <li key={feature} className="flex gap-2"><span className="text-violet-200">✓</span>{feature}</li>
              ))}
              <li className="flex gap-2"><span className="text-violet-200">✓</span>One payment for 12 months</li>
            </ul>
            <div className="mt-9 rounded-xl border border-violet-300/20 bg-white/[0.07] px-4 py-3 text-center text-sm font-semibold text-violet-100/80">
              Subscription checkout coming soon
            </div>
          </article>
        </section>

        <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-amber-300/20 bg-amber-500/[0.07] p-5 text-sm leading-6 text-amber-100/80">
          <strong className="text-amber-100">Payment setup in progress.</strong> These are BillChaser's new published plan prices. Recurring checkout is not active yet, so no payment will be collected from this page. Existing users keep their current access while checkout is being connected.
        </section>

        <section className="mx-auto mt-12 max-w-4xl text-center">
          <p className="text-sm text-violet-100/55">Questions about plans?</p>
          <a href="mailto:harshchaurasia076@gmail.com" className="mt-2 inline-block text-sm font-semibold text-violet-200 underline underline-offset-4 hover:text-white">Contact the founder</a>
          <p className="mt-6 text-xs text-violet-100/40">
            Interested in a brand partnership? <Link href="/sponsors" className="underline underline-offset-4 hover:text-white">Explore sponsorship options</Link>.
          </p>
        </section>

        <footer className="mt-16 border-t border-white/10 py-7 text-center text-xs text-violet-100/35">
          © 2026 BillChaser. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
