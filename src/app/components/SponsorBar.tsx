"use client";

import Link from "next/link";
import SponsorSlots from "./SponsorSlots";

export default function SponsorBar() {
  return (
    <section className="relative z-40 border-b border-violet-200/10 bg-[#090515] px-5 py-3 sm:px-8">
      <div className="mx-auto max-w-[1800px]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/65">
            Supported by BillChaser partners
          </p>
          <Link
            href="/sponsors#application"
            className="text-xs font-semibold text-violet-200/85 transition hover:text-white"
          >
            Become a sponsor · $9/mo →
          </Link>
        </div>
        <SponsorSlots />
      </div>
    </section>
  );
}
