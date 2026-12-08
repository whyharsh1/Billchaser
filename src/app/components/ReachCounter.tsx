"use client";

import { useEffect, useState } from "react";

export default function ReachCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function recordVisit() {
      try {
        const response = await fetch("/api/analytics/visit", {
          method: "POST",
          cache: "no-store",
        });
        if (!response.ok) return;

        const result: { uniqueBrowsers?: number } = await response.json();
        if (!cancelled && typeof result.uniqueBrowsers === "number") {
          setCount(result.uniqueBrowsers);
        }
      } catch {
        // Keep the homepage usable when analytics is temporarily unavailable.
      }
    }

    recordVisit();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-right backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-200/65">
        Reach so far
      </p>
      <p className="text-sm font-semibold text-white tabular-nums">
        {count === null ? "Counting…" : count.toLocaleString()}
      </p>
      <p className="text-[10px] text-violet-100/45">Unique browsers counted</p>
    </div>
  );
}
