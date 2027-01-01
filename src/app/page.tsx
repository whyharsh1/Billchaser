"use client";

import BrandMark from "./components/BrandMark";
import Link from "next/link";
import { useEffect, useState } from "react";
import ReachCounter from "./components/ReachCounter";
import ProductVisuals from "./components/ProductVisuals";

function Brand({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className="bc2-brand" aria-label="BillChaser home">
      <BrandMark size={small ? "sm" : "md"} />
      <span>BillChaser<span className="bc2-brand-period">.</span></span>
    </Link>
  );
}

export default function Home() {
  const [cookieVisible, setCookieVisible] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [tone, setTone] = useState<"Friendly" | "Firm" | "Final">("Friendly");

  useEffect(() => {
    const savedChoice = window.localStorage.getItem("billchaser_cookie_choice");
    if (savedChoice) setCookieVisible(false);
  }, []);

  useEffect(() => {
    const applySavedTheme = () => {
      const saved = window.localStorage.getItem("billchaser_theme_mode");
      const dark = saved === "dark" || (
        saved !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches
      );
      setIsDarkMode(dark);
    };

    applySavedTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (window.localStorage.getItem("billchaser_theme_mode") === "system" ||
          !window.localStorage.getItem("billchaser_theme_mode")) {
        applySavedTheme();
      }
    };

    window.addEventListener("billchaser-theme-change", applySavedTheme);
    window.addEventListener("storage", applySavedTheme);
    media.addEventListener?.("change", onSystemChange);
    return () => {
      window.removeEventListener("billchaser-theme-change", applySavedTheme);
      window.removeEventListener("storage", applySavedTheme);
      media.removeEventListener?.("change", onSystemChange);
    };
  }, []);

  function toggleSiteTheme() {
    const next = !isDarkMode;
    setIsDarkMode(next);
    window.localStorage.setItem("billchaser_theme_mode", next ? "dark" : "light");
    window.dispatchEvent(new Event("billchaser-theme-change"));
  }

  function chooseCookiePreference(choice: "accepted" | "essential") {
    window.localStorage.setItem("billchaser_cookie_choice", choice);
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(false);
  }

  function openCookieSettings() {
    window.localStorage.removeItem("billchaser_cookie_choice");
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(true);
  }

  const reminderExamples = {
    Friendly: "Hi Maya — hope your week is going well. Just bringing invoice INV-2041 back to the top of your inbox in case it slipped past. Please let me know if you need anything from me.",
    Firm: "Hi Maya, this is a quick follow-up on invoice INV-2041, which is still outstanding. Please confirm when we can expect the payment. Thank you.",
    Final: "Hello Maya, invoice INV-2041 remains unpaid despite our previous reminders. Please arrange payment or contact us today to discuss the next steps.",
  };

  return (
    <main className={`bc2-site ${isDarkMode ? "is-dark" : ""}`}>
      <header className="bc2-header">
        <div className="bc2-header-inner">
          <Brand />
          <nav className="bc2-main-nav" aria-label="Main navigation">
            <a className="is-active" href="#overview">Overview</a>
            <a href="#automation">Automation</a>
            <button type="button" onClick={toggleSiteTheme} aria-pressed={isDarkMode}>
              {isDarkMode ? "Light Mode" : "Dark Mode"}
            </button>
            <a href="#pricing">Pricing</a>
          </nav>
          <div className="bc2-header-actions">
            <a href="#pricing" className="bc2-price-link">$9/month</a>
            <Link href="/login" className="bc2-signin">Sign in</Link>
          </div>
        </div>
        <nav className="bc2-mobile-nav" aria-label="Mobile navigation">
          <a className="is-active" href="#overview">Overview</a>
          <a href="#automation">Automation</a>
          <button type="button" onClick={toggleSiteTheme}>{isDarkMode ? "Light" : "Dark"}</button>
          <a href="#pricing">Pricing</a>
        </nav>
      </header>

      <section id="overview" className="bc2-hero">
        <div className="bc2-hero-inner">
          <div className="bc2-hero-mascot"><BrandMark size="lg" /></div>
          <h1>Invoice Reminder Software for Small Businesses<br /><span>Payments in view.</span></h1>
          <p className="bc2-hero-copy">
            BillChaser is invoice reminder software for freelancers and small businesses. Track invoices, monitor paid and partially paid balances, and schedule polite email follow-ups before and after due dates—all in one clear workspace.
          </p>
          <div className="bc2-hero-actions">
            <a href="#product" className="bc2-primary-button">Explore Live <span aria-hidden="true">→</span></a>
            <a href="#automation" className="bc2-text-link">See how it works <span aria-hidden="true">›</span></a>
          </div>
          <div className="bc2-hero-benefits">
            <span><i /> Invoice tracking</span>
            <span><i /> Automated reminders</span>
            <span><i /> Payment reconciliation</span>
            <span><i /> Multi-currency support</span>
          </div>
        </div>
      </section>

      <ProductVisuals />

      <section id="automation" className="bc2-automation-section">
        <div className="bc2-section-heading centered">
          <p className="bc2-eyebrow">AUTOMATED FOLLOW-UPS</p>
          <h2>Automated invoice reminders, handled with care.</h2>
          <p className="bc2-section-description">
            A thoughtful reminder workflow that keeps you informed and your customers treated with respect.
          </p>
        </div>
        <div className="bc2-automation-grid">
          <article className="bc2-tone-card">
            <div className="bc2-tone-card-header">
              <h3>Writes like you, on your best day.</h3>
              <div className="bc2-tone-switch" role="group" aria-label="Reminder tone">
                {(["Friendly", "Firm", "Final"] as const).map((value) => (
                  <button key={value} type="button" className={tone === value ? "is-selected" : ""} onClick={() => setTone(value)} aria-pressed={tone === value}>{value}</button>
                ))}
              </div>
            </div>
            <div className="bc2-email-example">
              <div className="bc2-email-topline"><span>REMINDER PREVIEW</span><span>INV-2041</span></div>
              <p>{reminderExamples[tone]}</p>
              <div className="bc2-email-footer"><span>BillChaser reminder</span><span className="bc2-status-dot">Ready to review</span></div>
            </div>
            <p className="bc2-tone-footnote">Choose a tone that fits the conversation. Review your reminder settings before messages are sent.</p>
          </article>

          <article className="bc2-quiet-card">
            <div>
              <p className="bc2-eyebrow">LOCAL-TIME SCHEDULING</p>
              <h3>Quiet by design.</h3>
              <p>Set the delivery time and time zone that suit your workflow. BillChaser checks the schedule automatically.</p>
            </div>
            <div className="bc2-clock-wrap" aria-hidden="true">
              <div className="bc2-clock"><i className="bc2-clock-hour" /><i className="bc2-clock-minute" /><b /></div>
            </div>
            <p className="bc2-clock-caption">YOUR SEND WINDOW · 9:00 AM LOCAL TIME</p>
          </article>
        </div>

        <div className="bc2-feature-row">
          <article className="bc2-feature-card">
            <span className="bc2-feature-icon">↗</span>
            <p className="bc2-eyebrow">PAYMENT VISIBILITY</p>
            <h3>Know what is still outstanding.</h3>
            <p>See paid, partially paid and overdue balances without hunting through spreadsheets.</p>
          </article>
          <article className="bc2-feature-card">
            <span className="bc2-feature-icon">◷</span>
            <p className="bc2-eyebrow">AUTOMATION</p>
            <h3>Follow up on a schedule.</h3>
            <p>Configure pre-due, due-date and overdue reminders around your preferred delivery time.</p>
          </article>
          <article className="bc2-feature-card">
            <span className="bc2-feature-icon">⌁</span>
            <p className="bc2-eyebrow">PAYMENT RECONCILIATION</p>
            <h3>Keep payment status in sync.</h3>
            <p>Connect your Razorpay account to help reconcile invoice payments and remaining balances.</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="invoice-reminder-software-heading" className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="bc2-eyebrow">INVOICE REMINDER SOFTWARE</p>
          <h2 id="invoice-reminder-software-heading" className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            A clearer way to manage invoice follow-ups
          </h2>
          <p className="mt-5 text-base leading-8 opacity-80">
            Following up on unpaid invoices takes time, especially when due dates, partial payments and customer conversations are spread across spreadsheets and inboxes. BillChaser brings invoice records, payment status and scheduled email reminders into one workspace, so you can see what needs attention and keep a consistent process. For overdue invoice follow-up, check the remaining balance, review the reminder history and use a clear next step before contacting the customer.
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-lg font-bold">Keep every balance visible</h3>
              <p className="mt-2 leading-7 opacity-80">Track outstanding, overdue, paid and partially paid invoices. Update payment records and review reminder activity instead of relying on scattered notes.</p>
            </div>
            <div>
              <h3 className="text-lg font-bold">Follow up at the right time</h3>
              <p className="mt-2 leading-7 opacity-80">Set email reminders around invoice due dates and choose a delivery time that fits your time zone. Check payment status so follow-ups reflect what is still owed.</p>
            </div>
          </div>
          <div className="mt-8 border-t border-current/10 pt-7">
            <h3 className="text-xl font-bold">Invoice reminder questions</h3>
            <div className="mt-4 space-y-4">
              <details className="rounded-xl border border-current/10 p-4">
                <summary className="cursor-pointer font-semibold">What is invoice reminder software?</summary>
                <p className="mt-3 leading-7 opacity-80">Invoice reminder software helps businesses organize unpaid invoices and send payment follow-up emails on a schedule. Depending on the product, it may also track payment status, partial balances and reminder history.</p>
              </details>
              <details className="rounded-xl border border-current/10 p-4">
                <summary className="cursor-pointer font-semibold">When should I send an invoice payment reminder?</summary>
                <p className="mt-3 leading-7 opacity-80">A practical process may include a courteous note before the due date, a reminder on the due date and a follow-up after it becomes overdue. Adjust timing to your payment terms and customer relationship, and stop reminders when the balance is settled.</p>
              </details>
              <details className="rounded-xl border border-current/10 p-4">
                <summary className="cursor-pointer font-semibold">Can BillChaser track partial payments?</summary>
                <p className="mt-3 leading-7 opacity-80">Yes. BillChaser supports paid, partially paid and outstanding invoice statuses, helping you keep the remaining balance visible as payments are recorded.</p>
              </details>
              <details className="rounded-xl border border-current/10 p-4">
                <summary className="cursor-pointer font-semibold">Who is BillChaser designed for?</summary>
                <p className="mt-3 leading-7 opacity-80">BillChaser is designed for freelancers, consultants and small businesses that want a more organized way to track invoices and follow up with customers by email.</p>
              </details>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/resources" className="bc2-text-link">Explore invoice follow-up guides <span aria-hidden="true">→</span></Link>
            <Link href="/pricing" className="bc2-text-link">View plans <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      <section id="appearance" className="bc2-appearance-section">
        <div className="bc2-section-heading centered">
          <p className="bc2-eyebrow">APPEARANCE</p>
          <h2>Designed for focus.<br />Light or Dark.</h2>
          <p className="bc2-section-description">A calm workspace in the light, a focused workspace after hours.</p>
        </div>
        <div className="bc2-appearance-grid">
          <article className="bc2-appearance-light">
            <div className="bc2-appearance-label">SILVER MIST</div>
            <div className="bc2-mini-dashboard">
              <div className="bc2-mini-dashboard-head"><span>BillChaser / Overview</span><span>Workspace</span></div>
              <h3>Good morning.</h3>
              <p>Your receivables, at a glance.</p>
              <div className="bc2-mini-metrics"><span><small>Collected</small><b>$8,320</b></span><span><small>Outstanding</small><b>$3,890</b></span><span><small>Overdue</small><b>$1,270</b></span></div>
              <div className="bc2-mini-bars"><i /><i /><i /><i /><i /><i /><i /></div>
            </div>
          </article>
          <article className="bc2-appearance-dark">
            <div className="bc2-appearance-label">OBSIDIAN PRO</div>
            <div className="bc2-mini-dashboard dark">
              <div className="bc2-mini-dashboard-head"><span>BillChaser / Overview</span><span>Workspace</span></div>
              <h3>Good evening.</h3>
              <p>Your receivables, at a glance.</p>
              <div className="bc2-mini-metrics"><span><small>Collected</small><b>$8,320</b></span><span><small>Outstanding</small><b>$3,890</b></span><span><small>Overdue</small><b>$1,270</b></span></div>
              <div className="bc2-mini-bars"><i /><i /><i /><i /><i /><i /><i /></div>
            </div>
          </article>
        </div>
      </section>

      <section id="pricing" className="bc2-pricing-section">
        <div className="bc2-section-heading centered">
          <p className="bc2-eyebrow">PRICING</p>
          <h2>Simple, honest plans.</h2>
          <p className="bc2-section-description">Choose monthly flexibility or save with annual billing.</p>
        </div>
        <div className="bc2-pricing-grid">
          <article className="bc2-plan-card">
            <p className="bc2-plan-name">Monthly</p>
            <div className="bc2-plan-price">$9<span>/ month</span></div>
            <p className="bc2-plan-description">Flexible billing for your business.</p>
            <ul><li>Invoice creation and management</li><li>Customer and payment tracking</li><li>Scheduled payment reminders</li><li>Email activity and delivery history</li><li>Multi-currency support</li></ul>
            <button type="button" disabled>Subscriptions opening soon</button>
          </article>
          <article className="bc2-plan-card featured">
            <span className="bc2-plan-badge">BEST VALUE</span>
            <p className="bc2-plan-name">Annual</p>
            <div className="bc2-plan-price">$89<span>/ year</span></div>
            <p className="bc2-plan-description">One payment for twelve months.</p>
            <ul><li>Everything in the monthly plan</li><li>One annual payment</li><li>Save $19 compared with monthly billing</li><li>All workspace features included</li></ul>
            <button type="button" disabled>Subscriptions opening soon</button>
          </article>
        </div>
        <p className="bc2-pricing-note">Subscription checkout is temporarily unavailable while BillChaser completes payment-provider verification. The displayed prices are $9/month and $89/year; payments are not currently being accepted.</p>
      </section>

      <footer className="bc2-footer">
        <div className="bc2-footer-main">
          <div className="bc2-footer-brand"><Brand /><p>Quietly automating invoice follow-ups for modern businesses.</p></div>
          <div><strong>Product</strong><a href="#overview">Overview</a><a href="#product">Workspace preview</a><a href="#automation">Automation</a></div>
          <div><strong>Design</strong><a href="#appearance">Light &amp; Dark</a><a href="#pricing">Pricing</a></div>
          <div><strong>Company</strong><Link href="/login">Sign in</Link><a href="mailto:harshchaurasia076@gmail.com">Contact</a><Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy Policy</Link><Link href="/refunds">Refunds &amp; Cancellations</Link><button type="button" onClick={openCookieSettings}>Cookie settings</button></div>
          <div><strong>Resources</strong><Link href="/resources">All guides</Link><Link href="/resources/how-to-remind-clients-about-unpaid-invoices">Unpaid invoice email templates</Link><Link href="/resources/how-to-automate-invoice-reminders">Invoice reminder automation</Link><Link href="/resources/manual-vs-automated-invoice-reminders">Manual vs automated reminders</Link></div>
          <div className="bc2-founder-links">
            <strong>Founder</strong>
            <span>Harsh Chaurasia</span>
            <a href="https://x.com/whyharshh" target="_blank" rel="noopener noreferrer" aria-label="Harsh Chaurasia on X">X / Twitter ↗</a>
            <a href="mailto:harshchaurasia076@gmail.com" aria-label="Email Harsh Chaurasia">harshchaurasia076@gmail.com</a>
          </div>
        </div>
        <div className="bc2-footer-bottom"><span>© 2026 BillChaser. All rights reserved.</span><span>Crafted with calm precision.</span><ReachCounter /></div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}>
          <a
            href="https://indieship.app/products/billchaser"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Featured on IndieShip"
          >
            <img
              src="https://indieship.app/badges/billchaser.svg?theme=light"
              alt="Featured on IndieShip"
              width={260}
              height={54}
              loading="lazy"
            />
          </a>
        </div>
      </footer>

      {cookieVisible && (
        <div className="bc2-cookie-banner" role="dialog" aria-label="Cookie preferences">
          <p>We use essential cookies to keep you signed in and remember your preferences. Visitors counts one anonymous visit per browser tab session. We store a visit timestamp, not a visitor ID or IP address. <a href="#pricing">Learn more</a>.</p>
          <div><button type="button" onClick={() => chooseCookiePreference("essential")}>Essential only</button><button type="button" onClick={() => chooseCookiePreference("essential")}>Reject optional</button><button type="button" className="primary" onClick={() => chooseCookiePreference("accepted")}>Accept all</button></div>
        </div>
      )}
    </main>
  );
}
