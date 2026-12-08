"use client";

import { useEffect, useState } from "react";

export default function ReachCounter() {
  const [count, setCount] = useState<number | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function recordVisit() {
      try {
        const consent = window.localStorage.getItem("billchaser_cookie_choice");
        setConsentChecked(true);

        // Optional analytics is only counted after the visitor opts in.
        if (consent !== "accepted") return;

        // Prevent duplicate requests from repeated mounts in the same tab/session.
        const sessionKey = "billchaser_reach_recorded";
        if (window.sessionStorage.getItem(sessionKey) === "yes") return;
        window.sessionStorage.setItem(sessionKey, "yes");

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
        window.sessionStorage.removeItem("billchaser_reach_recorded");
        setConsentChecked(true);
        // Keep the homepage usable when analytics is temporarily unavailable.
      }
    }

    const handleConsentChange = () => {
      void recordVisit();
    };

    recordVisit();
    window.addEventListener("billchaser-consent-changed", handleConsentChange);

    return () => {
      cancelled = true;
      window.removeEventListener("billchaser-consent-changed", handleConsentChange);
    };
  }, []);

  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-right backdrop-blur">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-200/65">
        Community reach
      </p>
      <p className="text-sm font-semibold text-white tabular-nums">
        {count === null
          ? consentChecked
            ? "Opt-in analytics"
            : "Loading…"
          : count.toLocaleString()}
      </p>
      <p className="text-[10px] text-violet-100/45">Unique browsers counted</p>
    </div>
  );
}
