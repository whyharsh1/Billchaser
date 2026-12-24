import Link from "next/link";
import type { ReactNode } from "react";
import BrandMark from "./BrandMark";

type LegalPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  updated: string;
  children: ReactNode;
};

export default function LegalPageShell({
  eyebrow,
  title,
  description,
  updated,
  children,
}: LegalPageShellProps) {
  return (
    <main className="min-h-screen bg-[#f6f7f9] text-[#17191d]">
      <header className="sticky top-0 z-30 border-b border-[#e8e9ed] bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="BillChaser home">
            <BrandMark size="sm" />
            <span className="text-xl font-bold tracking-tight">BillChaser<span className="text-[#0877df]">.</span></span>
          </Link>
          <nav className="flex items-center gap-2 text-sm font-semibold">
            <Link href="/pricing" className="hidden rounded-full px-4 py-2 text-[#4b5563] transition hover:bg-[#f2f5f8] hover:text-[#111827] sm:inline-flex">Pricing</Link>
            <Link href="/login" className="rounded-full border border-[#e2e5ea] px-4 py-2 text-[#27303b] transition hover:border-[#cbd5e1] hover:bg-[#f7f9fb]">Sign in</Link>
            <Link href="/" className="hidden rounded-full bg-[#0877df] px-4 py-2 text-white shadow-sm transition hover:bg-[#0667c2] sm:inline-flex">BillChaser home</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-[#0877df]">{eyebrow}</p>
          <h1 className="text-4xl font-semibold tracking-[-0.045em] text-[#111317] sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[#59616c] sm:text-lg">{description}</p>
          <p className="mt-5 text-sm font-medium text-[#737b86]">Last updated: {updated}</p>
        </div>

        <article className="rounded-[28px] border border-[#e5e7eb] bg-white px-6 py-2 shadow-[0_18px_60px_rgba(25,35,50,0.055)] sm:px-10">
          <div className="divide-y divide-[#eceef1]">
            {children}
          </div>
        </article>

        <section className="mt-7 flex flex-col gap-3 rounded-2xl border border-[#dfe8f3] bg-[#edf5fd] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-[#172333]">Questions about this policy?</h2>
            <p className="mt-1 text-sm leading-6 text-[#536273]">Contact the BillChaser team and include the page or section you are asking about.</p>
          </div>
          <a href="mailto:harshchaurasia076@gmail.com?subject=BillChaser%20Policy%20Question" className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0877df] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0667c2]">Email BillChaser ↗</a>
        </section>

        <footer className="mt-10 flex flex-col gap-4 border-t border-[#e4e7eb] pt-6 text-sm text-[#6b7280] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 BillChaser. All rights reserved.</span>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 font-medium">
            <Link href="/terms" className="text-[#374151] hover:text-[#0877df]">Terms of Service</Link>
            <Link href="/privacy" className="text-[#374151] hover:text-[#0877df]">Privacy Policy</Link>
            <Link href="/refunds" className="text-[#374151] hover:text-[#0877df]">Refunds &amp; Cancellations</Link>
            <Link href="/" className="text-[#374151] hover:text-[#0877df]">Home</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
