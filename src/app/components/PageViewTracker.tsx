"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export default function PageViewTracker() {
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
        // Never interrupt a visitor's page navigation because analytics is unavailable.
      }
    }

    void recordPageView();
  }, [pathname]);

  return null;
}
