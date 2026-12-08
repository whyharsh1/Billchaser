"use client";

import { useEffect, useState } from "react";

export default function ReachCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function refreshCount() {
      try {
        const response = await fetch("/api/analytics/visit", { cache: "no-store" });
        if (!response.ok) return;
        const result: { uniqueBrowsers?: number } = await response.json();
        if (!cancelled && typeof result.uniqueBrowsers === "number") {
          setCount(result.uniqueBrowsers);
        }
      } catch {
        // Keep the page usable if the aggregate count is temporarily unavailable.
      }
    }

    async function recordConsentedVisit() {
      if (window.localStorage.getItem("billchaser_cookie_choice") !== "accepted") return;

      const sessionKey = "billchaser_reach_recorded";
      if (window.sessionStorage.getItem(sessionKey) === "yes") return;
      window.sessionStorage.setItem(sessionKey, "yes");

      try {
        const response = await fetch("/api/analytics/visit", {
          method: "POST",
          cache: "no-store",
        });
        if (!response.ok) {
          window.sessionStorage.removeItem(sessionKey);
          return;
        }

        const result: { uniqueBrowsers?: number } = await response.json();
        if (!cancelled && typeof result.uniqueBrowsers === "number") {
          setCount(result.uniqueBrowsers);
        }
      } catch {
        window.sessionStorage.removeItem(sessionKey);
      }
    }

    const handleConsentChange = () => {
      void recordConsentedVisit();
    };

    void refreshCount();
    void recordConsentedVisit();
    window.addEventListener("billchaser-consent-changed", handleConsentChange);

    return () => {
      cancelled = true;
      window.removeEventListener("billchaser-consent-changed", handleConsentChange);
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
