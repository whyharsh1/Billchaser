"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import SponsorSlots from "./SponsorSlots";

export default function SponsorBar() {
  const pathname = usePathname();
  const lastRecordedPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastRecordedPath.current === pathname) return;

    lastRecordedPath.current = pathname;

    async function recordPageView() {
      try {
        const response = await fetch("/api/analytics/visit", {
          method: "POST",
          cache: "no-store",
          keepalive: true,
        });

        if (!response.ok) return;

        const result: { pageViews?: number } = await response.json();

        if (typeof result.pageViews === "number") {
          window.dispatchEvent(
            new CustomEvent("billchaser-page-view-recorded", {
              detail: { pageViews: result.pageViews },
            })
          );
        }
      } catch {
        // Do not interrupt navigation if aggregate analytics is unavailable.
      }
    }

    void recordPageView();
  }, [pathname]);

  return (
    <section className="relative left-1/2 z-40 w-screen -translate-x-1/2 border-b border-violet-200/10 bg-[#090515] px-5 py-3 sm:px-8">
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
