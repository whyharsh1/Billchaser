"use client";

import Link from "next/link";
import BrandMark from "../components/BrandMark";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../lib/supabase";

const currentFeatures = [
  "Invoice and customer management",
  "Multi-currency invoice tracking",
  "Scheduled email reminders",
  "Custom reminder templates",
  "Email activity tracking",
  "Receivables dashboard",
];

export default function PricingPage() {
  const supabase = useMemo(() => createClient(), []);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const { data } = await supabase.auth.getUser();
        if (!cancelled) setSignedIn(Boolean(data.user));
      } catch {
        if (!cancelled) setSignedIn(false);
      }
    }
    void checkSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session?.user));
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [supabase]);

  return (
    <main className="bc-pricing-route">
      <header className="bc-pricing-nav">
        <Link href={signedIn ? "/dashboard" : "/"} className="bc-pricing-brand"><BrandMark size="sm"/><strong>BillChaser</strong></Link>
        <nav>{signedIn ? <><Link href="/dashboard">Workspace</Link><Link href="/invoices">Invoices</Link><Link href="/account">Account</Link></> : <><Link href="/">Home</Link><Link href="/login">Login</Link></>}</nav>
        <Link href={signedIn ? "/billing" : "/signup"} className="bc-pricing-nav-cta">{signedIn ? "Manage billing ↗" : "Get started ↗"}</Link>
      </header>

      <section className="bc-pricing-route-hero">
        <span className="bc-section-tag"><i>✧</i> SIMPLE BILLING</span>
        <h1>One clear plan.<br/><em>Better collections.</em></h1>
        <p>Start with the core receivables workspace today. The new AI collection capabilities will be introduced in stages as they are built and tested.</p>
        <div className="bc-pricing-trial"><span>7 DAYS FREE</span><strong>Try BillChaser before your first subscription payment.</strong><small>A payment method is required at checkout. The subscription renews automatically after the trial unless cancelled before it ends. Accounts that have already used the trial are charged at checkout.</small></div>
      </section>

      <section className="bc-pricing-route-cards">
        <article>
          <span className="bc-route-plan-label">MONTHLY PLAN</span>
          <div className="bc-route-price">$5 <small>/ month</small></div>
          <p>Flexible billing for businesses that prefer to pay monthly.</p>
          <ul>{currentFeatures.map((feature) => <li key={feature}>✓ {feature}</li>)}</ul>
          <Link href="/billing?plan=monthly">Choose monthly ↗</Link>
        </article>
        <article className="bc-route-plan-featured">
          <span className="bc-route-plan-label">ANNUAL · BEST VALUE</span>
          <div className="bc-route-price">$50 <small>/ year</small></div>
          <p>One payment for a full year. Equivalent to around $4.17 per month.</p>
          <ul>{currentFeatures.map((feature) => <li key={feature}>✓ {feature}</li>)}<li>✓ One payment for 12 months</li></ul>
          <Link href="/billing?plan=annual">Choose annual ↗</Link>
        </article>
      </section>

      <section className="bc-pricing-route-note"><strong>What happens after the trial?</strong><p>Eligible accounts begin their selected plan after the 7-day trial. Accounts that have already used a trial start the paid plan at checkout. You can manage or cancel your subscription from the Billing page.</p></section>
      <footer className="bc-pricing-route-footer"><Link href="/">← Back to BillChaser</Link><span>© 2026 BillChaser</span><a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Pricing%20Question" target="_blank" rel="noopener noreferrer">Contact the founder</a></footer>
    </main>
  );
}
