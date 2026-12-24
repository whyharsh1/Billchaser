"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandMark from "./BrandMark";

type ThemeMode = "light" | "dark" | "system";
type NavItem = { href: string; label: string };

const primaryItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/invoices", label: "My Invoices" },
  { href: "/customers", label: "Clients" },
  { href: "/settings/reminders", label: "Settings" },
];

const sidebarGroups: { title: string; items: NavItem[] }[] = [
  { title: "Collections", items: [
    { href: "/reminder-history", label: "Email Reminder History" },
    { href: "/email-activity", label: "Email Activity" },
  ]},
  { title: "Automation & setup", items: [
    { href: "/settings/reminders", label: "Reminder Settings" },
    { href: "/settings/email", label: "Email Management" },
    { href: "/settings/payments", label: "Payment Integrations" },
  ]},
  { title: "Account", items: [
    { href: "/account", label: "My Account" },
    { href: "/billing", label: "Billing & Subscription" },
    { href: "/pricing", label: "Plans & Pricing" },
  ]},
  { title: "More", items: [
    { href: "/sponsors", label: "Partner with BillChaser" },
  ]},
];

function isWorkspaceRoute(pathname: string) {
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname.startsWith("/auth/")
  ) return false;

  return [
    "/dashboard", "/invoices", "/customers", "/settings",
    "/email-activity", "/reminder-history", "/account",
    "/billing", "/pricing", "/sponsors",
  ].some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

function routeIsActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  if (href === "/invoices") return pathname === href || pathname.startsWith("/invoices/");
  if (href === "/settings/reminders") {
    return pathname === "/settings" || pathname === href || pathname.startsWith(href + "/");
  }
  return pathname === href || pathname.startsWith(href + "/");
}

function getPageGuide(pathname: string) {
  if (pathname === "/dashboard") return {
    eyebrow: "WORKSPACE ROUTINE",
    title: "A clear picture of money owed to you.",
    description: "Use the dashboard as your daily starting point: review overdue balances, check upcoming due dates and open the invoice that needs attention.",
    steps: [
      ["Keep invoices current", "Record full and partial payments as they arrive.", "/invoices"],
      ["Set a calm follow-up schedule", "Choose the delivery time and time zone for your reminders.", "/settings/reminders"],
      ["Check the message trail", "Confirm which reminder attempts were accepted or failed.", "/reminder-history"],
    ],
  };

  if (pathname === "/invoices" || pathname.startsWith("/invoices/")) {
    const isNew = pathname.endsWith("/new");
    const isDetails = pathname.endsWith("/details") || /^\/invoices\/[^/]+$/.test(pathname);
    return {
      eyebrow: "INVOICE WORKFLOW",
      title: isNew ? "A few checks before you save." : isDetails ? "Keep each invoice in sync." : "From invoice to payment, in one place.",
      description: isNew
        ? "Check the customer email, currency, invoice number and due date before saving. A correct due date is what lets the reminder schedule work as expected."
        : "Update the invoice when money arrives. Recording partial payments keeps the remaining balance accurate and helps prevent unnecessary follow-ups.",
      steps: [
        ["Create and organise", "Keep the customer and invoice details accurate.", "/invoices/new"],
        ["Record what arrives", "Update paid or partially paid amounts.", "/invoices"],
        ["Review follow-ups", "Use the reminder history to verify email attempts.", "/reminder-history"],
      ],
    };
  }

  if (pathname === "/customers") return {
    eyebrow: "CUSTOMER DIRECTORY",
    title: "Good customer records make follow-ups smoother.",
    description: "Keep names and email addresses consistent so each invoice and reminder reaches the right person. A customer can be associated with more than one invoice.",
    steps: [
      ["Check contact details", "Use the billing contact who should receive invoice reminders.", "/customers"],
      ["Review open balances", "See which invoices are waiting for payment.", "/invoices"],
      ["Keep the conversation visible", "Review the reminder activity for each invoice.", "/reminder-history"],
    ],
  };

  if (pathname.startsWith("/settings/reminders") || pathname === "/settings") return {
    eyebrow: "AUTOMATED REMINDERS",
    title: "Your schedule should suit your working day.",
    description: "Choose a time zone and local delivery time, then select the reminder stages you want enabled. The background scheduler checks for eligible invoices; that does not mean every invoice receives an email at each scheduler check.",
    steps: [
      ["Choose local delivery time", "Use the time zone of the business sending the reminder.", "/settings/reminders"],
      ["Keep payment status accurate", "A paid invoice should no longer need a reminder.", "/invoices"],
      ["Verify the outcome", "Check the reminder log for sent and failed attempts.", "/reminder-history"],
    ],
  };

  if (pathname.startsWith("/settings/email")) return {
    eyebrow: "EMAIL WORKSPACE",
    title: "Keep every reminder on-brand and easy to recognise.",
    description: "Review your sender identity and the wording used in customer emails. After changing a template, send a test before relying on it for live collection messages.",
    steps: [
      ["Review sender settings", "Check the sending identity and configured domain.", "/settings/email"],
      ["Preview the message", "Make sure the invoice number and amount are clear.", "/invoices"],
      ["Inspect the send record", "Confirm whether Resend accepted the request.", "/email-activity"],
    ],
  };

  if (pathname.startsWith("/settings/payments")) return {
    eyebrow: "PAYMENT RECONCILIATION",
    title: "Connect payments so balances stay accurate.",
    description: "After connecting a gateway, register the displayed webhook endpoint in that provider's dashboard and verify the signed events. A payment update should be reflected in the invoice's remaining balance.",
    steps: [
      ["Connect the account", "Use the payment account that receives the invoice payment.", "/settings/payments"],
      ["Verify webhook events", "Test both successful and partial payment notifications.", "/settings/payments"],
      ["Check the invoice balance", "Confirm the outstanding amount changes after a payment.", "/invoices"],
    ],
  };

  if (pathname === "/reminder-history") return {
    eyebrow: "REMINDER AUDIT TRAIL",
    title: "Know what BillChaser attempted to send.",
    description: "Use each record to review its invoice, recipient, timestamp and message. An accepted send request is not the same as proof that the recipient opened or paid the invoice.",
    steps: [
      ["Review the status", "Open failed records to read the available error reason.", "/email-activity"],
      ["Open the invoice", "Check the current balance and payment status.", "/invoices"],
      ["Adjust future timing", "Change the schedule in reminder settings.", "/settings/reminders"],
    ],
  };

  if (pathname === "/email-activity") return {
    eyebrow: "EMAIL ACTIVITY",
    title: "Follow the delivery trail, not just the send button.",
    description: "Review the email events recorded for your workspace. Use the invoice link to compare email activity with the balance and payment history.",
    steps: [
      ["Inspect recent activity", "Look for accepted requests and reported failures.", "/email-activity"],
      ["Check reminder history", "Review the specific automated reminder attempts.", "/reminder-history"],
      ["Update email settings", "Keep the sender and message configuration current.", "/settings/email"],
    ],
  };

  if (pathname === "/account") return {
    eyebrow: "ACCOUNT & ACCESS",
    title: "Your account, workspace and plan details.",
    description: "Keep your sign-in email secure and review your subscription information before changing or cancelling a plan.",
    steps: [
      ["Review account details", "Confirm which email is linked to this workspace.", "/account"],
      ["Manage your subscription", "Open billing for current plan and renewal details.", "/billing"],
      ["Review available plans", "Compare monthly and annual pricing.", "/pricing"],
    ],
  };

  if (pathname === "/billing") return {
    eyebrow: "BILLING",
    title: "Stay in control of your BillChaser subscription.",
    description: "Review the current subscription status and any available billing actions here. Invoice payment integrations are managed separately from your BillChaser subscription.",
    steps: [
      ["Check your subscription", "Review plan interval and current status.", "/billing"],
      ["Manage account details", "Return to your account information.", "/account"],
      ["Compare plans", "Review the available subscription options.", "/pricing"],
    ],
  };

  if (pathname === "/pricing") return {
    eyebrow: "SIMPLE SUBSCRIPTION PRICING",
    title: "Choose a plan that fits your workflow.",
    description: "BillChaser's listed plans are $9 per month or $89 per year. Check the checkout availability notice on this page before expecting a new subscription payment to be accepted.",
    steps: [
      ["Monthly", "$9 per month with monthly flexibility.", "/pricing"],
      ["Annual", "$89 for 12 months, a saving against monthly billing.", "/pricing"],
      ["Questions", "Contact the BillChaser team about a plan.", "/account"],
    ],
  };

  if (pathname === "/sponsors") return {
    eyebrow: "PARTNERSHIPS",
    title: "Reach businesses that care about cash flow.",
    description: "Use the sponsorship page to review the available placement and submit a partnership enquiry with clear company and contact details.",
    steps: [
      ["Review placement details", "Understand the audience and placement format.", "/sponsors"],
      ["Send an enquiry", "Provide a work email and company website.", "/sponsors"],
      ["Return to your workspace", "Continue managing invoice collections.", "/dashboard"],
    ],
  };

  return null;
}

export default function WorkspaceChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const showWorkspace = isWorkspaceRoute(pathname);
  const [theme, setTheme] = useState<ThemeMode>("system");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const guide = showWorkspace ? getPageGuide(pathname) : null;

  useEffect(() => {
    const loadSavedTheme = () => {
      try {
        const saved = window.localStorage.getItem("billchaser_theme_mode");
        if (saved === "light" || saved === "dark" || saved === "system") {
          setTheme(saved);
        }
      } catch {
        // Use the system theme if storage is unavailable.
      }
    };

    loadSavedTheme();
    window.addEventListener("billchaser-theme-change", loadSavedTheme);
    window.addEventListener("storage", loadSavedTheme);
    return () => {
      window.removeEventListener("billchaser-theme-change", loadSavedTheme);
      window.removeEventListener("storage", loadSavedTheme);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.bcTheme = resolved;
      document.documentElement.dataset.bcThemeMode = theme;
      document.body.dataset.bcTheme = resolved;
    };
    apply();
    media.addEventListener?.("change", apply);
    return () => media.removeEventListener?.("change", apply);
  }, [theme]);

  useEffect(() => setMobileSidebarOpen(false), [pathname]);

  function chooseTheme(value: ThemeMode) {
    setTheme(value);
    try {
      window.localStorage.setItem("billchaser_theme_mode", value);
      window.dispatchEvent(new Event("billchaser-theme-change"));
    } catch {
      // Keep the selection for this session when storage is blocked.
    }
  }

  if (!showWorkspace) return <>{children}</>;

  return (
    <div className="bc-app-shell">
      <header className="bc-global-header">
        <div className="bc-global-brand">
          <button
            type="button"
            className="bc-mobile-menu-button"
            aria-label={mobileSidebarOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileSidebarOpen}
            onClick={() => setMobileSidebarOpen((value) => !value)}
          >
            <span /><span /><span />
          </button>
          <Link href="/dashboard" className="bc-brand-link">
            <BrandMark size="md" />
            <span className="bc-brand-copy">
              <strong>BillChaser<span>.</span></strong>
              <small>Your business payments, under control.</small>
            </span>
          </Link>
        </div>

        <nav className="bc-primary-nav" aria-label="Main navigation">
          {primaryItems.map((item) => {
            const active = item.href === "/settings/reminders"
              ? pathname === "/settings" || pathname.startsWith("/settings/")
              : routeIsActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "is-active" : ""} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="bc-header-actions">
          <div className="bc-theme-switcher" role="group" aria-label="Appearance">
            {(["light", "dark", "system"] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={theme === mode ? "is-selected" : ""}
                aria-pressed={theme === mode}
                onClick={() => chooseTheme(mode)}
                title={mode === "system" ? "Use device appearance" : "Use " + mode + " mode"}
              >
                {mode === "light" ? "Light" : mode === "dark" ? "Dark" : "System"}
              </button>
            ))}
          </div>
          <Link href="/invoices/new" className="bc-create-invoice">+ Create Invoice</Link>
        </div>
      </header>

      <aside className={"bc-sidebar" + (mobileSidebarOpen ? " is-open" : "")} aria-label="Workspace tools">
        <div className="bc-sidebar-scroll">
          <div className="bc-sidebar-brand-card" aria-label="BillChaser Smart Workspace">
            <BrandMark size="sm" />
            <span className="bc-sidebar-brand-copy">
              <strong>BillChaser</strong>
              <small>Smart Workspace</small>
            </span>
          </div>
          <p className="bc-sidebar-heading">Workspace</p>
          <Link href="/dashboard" className={pathname === "/dashboard" ? "bc-sidebar-link is-active" : "bc-sidebar-link"}>
            <span className="bc-nav-glyph" aria-hidden="true">⌂</span> Overview
          </Link>
          <Link href="/invoices" className={routeIsActive(pathname, "/invoices") ? "bc-sidebar-link is-active" : "bc-sidebar-link"}>
            <span className="bc-nav-glyph" aria-hidden="true">▤</span> Invoice register
          </Link>
          <Link href="/customers" className={pathname === "/customers" ? "bc-sidebar-link is-active" : "bc-sidebar-link"}>
            <span className="bc-nav-glyph" aria-hidden="true">♙</span> Client directory
          </Link>

          {sidebarGroups.map((group) => (
            <section className="bc-sidebar-group" key={group.title}>
              <p className="bc-sidebar-heading">{group.title}</p>
              {group.items.map((item) => {
                const active = routeIsActive(pathname, item.href);
                return (
                  <Link key={item.href} href={item.href} className={active ? "bc-sidebar-link is-active" : "bc-sidebar-link"} aria-current={active ? "page" : undefined}>
                    <span className="bc-nav-glyph" aria-hidden="true">›</span>{item.label}
                  </Link>
                );
              })}
            </section>
          ))}
        </div>
      </aside>

      {mobileSidebarOpen ? (
        <button type="button" className="bc-sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileSidebarOpen(false)} />
      ) : null}

      <div className="bc-main-content">
        <div className="bc-page-content">{children}</div>
        {guide ? (
          <section className="bc-workspace-guide" aria-labelledby="bc-guide-title">
            <div className="bc-guide-heading">
              <span>{guide.eyebrow}</span>
              <h2 id="bc-guide-title">{guide.title}</h2>
              <p>{guide.description}</p>
            </div>
            <div className="bc-guide-grid">
              {guide.steps.map(([title, description, href], index) => (
                <Link href={href || "/dashboard"} className="bc-guide-card" key={title}>
                  <span className="bc-guide-number">0{index + 1}</span>
                  <strong>{title}</strong>
                  <p>{description}</p>
                  <span className="bc-guide-link">Open section <span aria-hidden="true">→</span></span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
        <footer className="bc-app-footer">
          <span>BillChaser · Your business payments, under control.</span>
          <span>Invoice follow-ups, made clearer.</span>
          <nav aria-label="Legal links" className="flex flex-wrap items-center gap-4 text-xs">
            <Link href="/terms" className="transition hover:underline">Terms of Service</Link>
            <Link href="/privacy" className="transition hover:underline">Privacy Policy</Link>
            <Link href="/refunds" className="transition hover:underline">Refunds &amp; Cancellations</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
