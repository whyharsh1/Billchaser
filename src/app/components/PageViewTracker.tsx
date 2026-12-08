"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VISIT_SESSION_KEY = "billchaser_visit_recorded_v1";

export default function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;

    // Count only once in this tab session. Refreshes and route changes are ignored.
    // If session storage is unavailable, skip tracking rather than risk inflating the count.
    try {
      if (window.sessionStorage.getItem(VISIT_SESSION_KEY)) return;
      window.sessionStorage.setItem(VISIT_SESSION_KEY, "pending");
    } catch {
      return;
    }

    async function recordVisit() {
      try {
        const response = await fetch("/api/analytics/visit", {
          method: "POST",
          cache: "no-store",
          keepalive: true,
        });

        if (!response.ok) {
          window.sessionStorage.removeItem(VISIT_SESSION_KEY);
          return;
        }

        const result: { visits?: number } = await response.json();

        window.sessionStorage.setItem(VISIT_SESSION_KEY, "yes");

        if (typeof result.visits === "number") {
          window.dispatchEvent(
            new CustomEvent("billchaser-visit-recorded", {
              detail: { visits: result.visits },
            })
          );
        }
      } catch {
        try {
          window.sessionStorage.removeItem(VISIT_SESSION_KEY);
        } catch {
          // Ignore storage cleanup errors; analytics must never block the app.
        }
      }
    }

    void recordVisit();
  }, [pathname]);

  return null;
}
