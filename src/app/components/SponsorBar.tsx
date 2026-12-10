"use client";

import Link from "next/link";

export default function SponsorBar() {
  return (
    <section className="relative left-1/2 z-40 w-screen -translate-x-1/2 border-b border-violet-200/10 bg-[#090515] px-5 py-3 sm:px-8">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
        <span className="text-xs font-semibold text-violet-100/75">
          Simple plans: $5/month or $50/year
        </span>
        <span className="hidden text-violet-100/30 sm:inline">·</span>
        <Link
          href="/pricing"
          className="text-xs font-bold text-violet-200 transition hover:text-white"
        >
          Explore pricing →
        </Link>
      </div>
    </section>
  );
}
