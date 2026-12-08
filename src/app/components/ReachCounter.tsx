"use client";

import { useEffect, useState } from "react";

type PageViewEvent = CustomEvent<{ pageViews?: number }>;

export default function ReachCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function refreshCount() {
      try {
        const response = await fetch("/api/analytics/visit", { cache: "no-store" });
        if (!response.ok) return;

        const result: { pageViews?: number } = await response.json();
        if (!cancelled && typeof result.pageViews === "number") {
          setCount(result.pageViews);
        }
      } catch {
        // Keep the homepage usable if the aggregate counter is unavailable.
      }
    }

    function handlePageView(event: Event) {
      const pageViews = (event as PageViewEvent).detail?.pageViews;
      if (typeof pageViews === "number") setCount(pageViews);
      else void refreshCount();
    }

    void refreshCount();
    window.addEventListener("billchaser-page-view-recorded", handlePageView);

    return () => {
      cancelled = true;
      window.removeEventListener("billchaser-page-view-recorded", handlePageView);
    };
  }, []);

  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-center backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-200/65">
        Community reach
      </p>
      <p className="text-lg font-semibold text-white tabular-nums">
        {count === null ? "—" : count.toLocaleString()}
      </p>
    </div>
  );
}
