"use client";

import { useEffect, useState } from "react";

type VisitEvent = CustomEvent<{ visits?: number }>;

export default function ReachCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function refreshCount() {
      try {
        const response = await fetch("/api/analytics/visit", { cache: "no-store" });
        if (!response.ok) return;

        const result: { visits?: number } = await response.json();
        if (!cancelled && typeof result.visits === "number") {
          setCount(result.visits);
        }
      } catch {
        // Keep the homepage usable if the aggregate counter is unavailable.
      }
    }

    function handleVisit(event: Event) {
      const visits = (event as VisitEvent).detail?.visits;
      if (typeof visits === "number") setCount(visits);
      else void refreshCount();
    }

    void refreshCount();
    window.addEventListener("billchaser-visit-recorded", handleVisit);

    return () => {
      cancelled = true;
      window.removeEventListener("billchaser-visit-recorded", handleVisit);
    };
  }, []);

  return (
    <div className="bc2-visitors" aria-label="Total recorded visitors">
      <span>Visitors</span>
      <strong>{count === null ? "—" : count.toLocaleString()}</strong>
    </div>
  );
}
