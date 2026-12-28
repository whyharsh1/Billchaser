"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VISIT_SESSION_KEY = "billchaser_visit_recorded_v1";

export default function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!["billchaser.net", "www.billchaser.net"].includes(window.location.hostname)) return;

    const scriptId = "billchaser-seabird-analytics";
    function syncAnalyticsConsent() {
      let accepted = false;
      try {
        accepted = window.localStorage.getItem("billchaser_cookie_choice") === "accepted";
      } catch {
        // Fail closed when consent cannot be read.
      }
      const existing = document.getElementById(scriptId);
      if (!accepted) {
        // Removing a script cannot undo executed code; reload to stop tracking.
        if (existing) window.location.reload();
        return;
      }
      if (existing) return;
      const script = document.createElement("script");
      script.id = scriptId;
      script.defer = true;
      script.dataset.websiteId = "180v0a1e1w3r2h2a";
      script.src = "https://tryseabird.com/js/script.js";
      document.head.appendChild(script);
    }

    syncAnalyticsConsent();
    window.addEventListener("billchaser-consent-changed", syncAnalyticsConsent);
    window.addEventListener("storage", syncAnalyticsConsent);
    return () => {
      window.removeEventListener("billchaser-consent-changed", syncAnalyticsConsent);
      window.removeEventListener("storage", syncAnalyticsConsent);
    };
  }, []);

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
