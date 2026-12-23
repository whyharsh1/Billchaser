"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

type AccessState = "checking" | "allowed" | "blocked" | "error";

const protectedPrefixes = [
  "/dashboard",
  "/invoices",
  "/customers",
  "/settings",
  "/email-activity",
  "/reminder-history",
];

function requiresSubscription(pathname: string) {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

export default function SubscriptionGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<AccessState>("checking");

  useEffect(() => {
    let cancelled = false;

    if (!requiresSubscription(pathname)) {
      setState("allowed");
      return;
    }

    async function checkAccess() {
      setState("checking");

      try {
        // Create the browser client only in the browser effect, not during
        // Next.js server prerendering of this client component.
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user || !session.access_token) {
          const next = encodeURIComponent(pathname);
          router.replace("/login?next=" + next);
          return;
        }

        const response = await fetch("/api/billing/subscription", {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login?next=" + encodeURIComponent(pathname));
          return;
        }

        if (!response.ok) {
          throw new Error("Billing access could not be verified.");
        }

        const result = await response.json();

        if (cancelled) return;
        if (result.hasAccess) {
          setState("allowed");
        } else {
          setState("blocked");
          router.replace("/billing");
        }
      } catch (error) {
        console.error("Subscription access check failed:", error);
        if (!cancelled) setState("error");
      }
    }

    void checkAccess();

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (requiresSubscription(pathname) && state !== "allowed") {
    return (
      <main className="bc-auth flex min-h-screen items-center justify-center bg-[#16072f] px-5 text-white">
        <section className="w-full max-w-md rounded-3xl border border-violet-300/20 bg-white/[0.05] p-8 text-center">
          <h1 className="text-2xl font-bold">
            {state === "error"
              ? "Unable to verify your plan"
              : "Checking your BillChaser plan"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-violet-100/65">
            {state === "error"
              ? "We couldn't confirm your subscription status. Please try again."
              : state === "blocked"
                ? "Your billing page is opening so you can start or manage a plan."
                : "Please wait while we securely verify your account access."}
          </p>
          {state === "error" ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl bg-white px-5 py-3 font-semibold text-[#180c35]"
            >
              Try again
            </button>
          ) : null}
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
