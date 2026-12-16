"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";\nimport type { FormEvent } from "react";
import { createClient } from "../lib/supabase";

type Invoice = {
  id: string;
  customer_name: string;
  customer_email: string | null;
  invoice_number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  status: string;
};

function todayUtcDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function daysUntilDue(date: string) {
  const due = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(due.getTime())) return null;
  return Math.round((due.getTime() - todayUtcDate().getTime()) / 86_400_000);
}

function invoiceStatus(invoice: Invoice) {
  if (invoice.status?.toLowerCase() === "paid") return "Paid";
  const days = daysUntilDue(invoice.due_date);
  if (days === null) return "Unpaid";
  if (days < 0) return "Overdue";
  if (days <= 7) return "Due soon";
  return "Unpaid";
}

function formatAmount(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", maximumFractionDigits: 2 }).format(Number(amount || 0));
  } catch {
    return `${currency || "USD"} ${Number(amount || 0).toFixed(2)}`;
  }
}

function totalsByCurrency(rows: Invoice[]) {
  const values = new Map<string, number>();
  rows.forEach((row) => values.set(row.currency || "USD", (values.get(row.currency || "USD") || 0) + Number(row.amount || 0)));
  if (!values.size) return ["—"];
  return Array.from(values.entries()).map(([currency, amount]) => formatAmount(amount, currency));
}

function StatusPill({ value }: { value: string }) {
  const style = value === "Paid" ? "bc-status-paid" : value === "Overdue" ? "bc-status-overdue" : value === "Due soon" ? "bc-status-soon" : "bc-status-open";
  return <span className={`bc-status-pill ${style}`}>{value}</span>;
}

export default function Dashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<Invoice[] | null>(null);
  const [searchMessage, setSearchMessage] = useState("");
  const supabase = useMemo(() => createClient(), []);

  const loadInvoices = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setMessage("Please log in to view your receivables.");
        setInvoices([]);
        return;
      }
      const { data, error } = await supabase
        .from("invoices")
        .select("id, customer_name, customer_email, invoice_number, amount, currency, issue_date, due_date, status")
        .eq("user_id", user.id)
        .order("issue_date", { ascending: false });
      if (error) {
        setMessage("Could not load invoices: " + error.message);
        return;
      }
      setInvoices((data || []) as Invoice[]);
      setMessage("");
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setMessage("Something went wrong while loading your receivables.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [supabase]);

  useEffect(() => { loadInvoices(); }, [loadInvoices]);

  const paid = invoices.filter((invoice) => invoiceStatus(invoice) === "Paid");
  const overdue = invoices.filter((invoice) => invoiceStatus(invoice) === "Overdue");
  const dueSoon = invoices.filter((invoice) => invoiceStatus(invoice) === "Due soon");
  const outstanding = invoices.filter((invoice) => invoiceStatus(invoice) !== "Paid");
  const recent = invoices.slice(0, 6);
  const overdueTotal = totalsByCurrency(overdue);
  const outstandingTotal = totalsByCurrency(outstanding);
  const paidTotal = totalsByCurrency(paid);
  const dueSoonTotal = totalsByCurrency(dueSoon);

  function askLedger(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim().toLowerCase();
    if (!text) {
      setSearchResult(null);
      setSearchMessage("");
      return;
    }
    let rows = invoices;
    const dayMatch = text.match(/(?:over|more than|older than)\s*(\d+)\s*days?/);
    if (dayMatch) {
      const threshold = Number(dayMatch[1]);
      rows = rows.filter((invoice) => {
        const difference = daysUntilDue(invoice.due_date);
        return invoiceStatus(invoice) === "Overdue" && difference !== null && Math.abs(difference) >= threshold;
      });
    } else if (text.includes("overdue") || text.includes("late")) {
      rows = rows.filter((invoice) => invoiceStatus(invoice) === "Overdue");
    } else if (text.includes("paid") || text.includes("collected")) {
      rows = rows.filter((invoice) => invoiceStatus(invoice) === "Paid");
    } else if (text.includes("due soon") || text.includes("this week")) {
      rows = rows.filter((invoice) => invoiceStatus(invoice) === "Due soon");
    } else {
      const terms = text.replace(/who|owes|me|money|show|find|which|client|customer|invoice|invoices|the|for|please/g, " ").trim().split(/\s+/).filter(Boolean);
      rows = rows.filter((invoice) => terms.some((term) => [invoice.customer_name, invoice.customer_email || "", invoice.invoice_number].join(" ").toLowerCase().includes(term)));
    }
    setSearchResult(rows);
    setSearchMessage(`Found ${rows.length} matching invoice${rows.length === 1 ? "" : "s"} in your current records.`);
  }

  const tableRows = searchResult ?? recent;

  return (
    <main className="bc-app-shell">
      <aside className="bc-app-sidebar">
        <Link href="/" className="bc-app-brand"><span className="bc-app-mark">↗</span><strong>BillChaser</strong></Link>
        <div className="bc-workspace-picker"><span className="bc-workspace-avatar">B</span><span><strong>My workspace</strong><small>Accounts receivable</small></span><b>⌄</b></div>
        <p className="bc-app-nav-label">WORKSPACE</p>
        <a className="bc-app-nav-active" href="#overview"><span>▦</span> Overview</a>
        <Link className="bc-app-nav-link" href="/invoices"><span>▤</span> Invoices</Link>
        <Link className="bc-app-nav-link" href="/customers"><span>♙</span> Customers</Link>
        <a className="bc-app-nav-link" href="#collections"><span>↗</span> Collections</a>
        <a className="bc-app-nav-link" href="#intelligence"><span>✧</span> Intelligence</a>
        <a className="bc-app-nav-link" href="#forecast"><span>◷</span> Forecast</a>
        <p className="bc-app-nav-label bc-app-nav-label-spaced">PREFERENCES</p>
        <Link className="bc-app-nav-link" href="/settings/email"><span>✉</span> Email settings</Link>
        <Link className="bc-app-nav-link" href="/settings"><span>⚙</span> Settings</Link>
        <Link className="bc-app-nav-link" href="/billing"><span>◇</span> Billing</Link>
        <div className="bc-app-sidebar-bottom"><div className="bc-help-orb">?</div><div><strong>Need a hand?</strong><small>Visit the help centre</small></div><span>↗</span></div>
      </aside>

      <section className="bc-app-main">
        <header className="bc-app-topbar">
          <div className="bc-app-breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>
          <div className="bc-app-top-actions"><Link href="/settings/email">Email settings</Link><Link href="/account" className="bc-app-profile">H</Link></div>
        </header>

        <div className="bc-app-content" id="overview">
          <div className="bc-app-welcome">
            <div><p className="bc-eyebrow">YOUR RECEIVABLES, AT A GLANCE</p><h1>Good to see you.</h1><p>Here’s what’s happening across your invoices and collections.</p></div>
            <div className="bc-welcome-actions"><button type="button" onClick={() => loadInvoices(true)} disabled={loading || refreshing}>{refreshing ? "Refreshing…" : "↻ Refresh"}</button><Link href="/invoices/new">＋ New invoice</Link></div>
          </div>

          {message && <div className="bc-app-alert">{message}</div>}

          <section className="bc-metric-grid">
            <article className="bc-metric-card"><div><span>Total outstanding</span><i>↗</i></div><strong>{outstandingTotal.join(" · ")}</strong><small>{outstanding.length} unpaid invoices</small></article>
            <article className="bc-metric-card bc-metric-overdue"><div><span>Overdue</span><i>!</i></div><strong>{overdueTotal.join(" · ")}</strong><small>{overdue.length} need attention</small></article>
            <article className="bc-metric-card"><div><span>Due in 7 days</span><i>◷</i></div><strong>{dueSoonTotal.join(" · ")}</strong><small>{dueSoon.length} upcoming invoices</small></article>
            <article className="bc-metric-card bc-metric-paid"><div><span>Collected</span><i>✓</i></div><strong>{paidTotal.join(" · ")}</strong><small>{paid.length} marked as paid</small></article>
          </section>

          <section className="bc-ledger-card" id="intelligence">
            <div className="bc-ledger-heading"><div><span className="bc-ledger-icon">✧</span><div><h2>Ask Your Ledger</h2><p>Find invoices and collection details in plain language.</p></div></div><span className="bc-preview-pill">Smart search preview</span></div>
            <form className="bc-ledger-form" onSubmit={askLedger}><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “Who owes me money over 15 days?”" aria-label="Ask Your Ledger"/><button type="submit">Search ↗</button></form>
            <div className="bc-ledger-prompts"><button type="button" onClick={() => setQuery("Show overdue invoices")}>Overdue invoices</button><button type="button" onClick={() => setQuery("Who owes me money over 15 days?")}>Over 15 days overdue</button><button type="button" onClick={() => setQuery("Which invoices are due this week?")}>Due this week</button><button type="button" onClick={() => setQuery("Show paid invoices")}>Paid invoices</button></div>
            {searchMessage && <p className="bc-ledger-result">{searchMessage} This preview searches the invoice data currently available in your workspace.</p>}
          </section>

          <div className="bc-app-lower-grid">
            <section className="bc-panel" id="collections">
              <div className="bc-panel-heading"><div><h2>Collection priorities</h2><p>Overdue invoices that may need a follow-up.</p></div><span className="bc-count-pill">{overdue.length} overdue</span></div>
              {loading ? <div className="bc-panel-empty">Loading collection priorities…</div> : overdue.length === 0 ? <div className="bc-panel-empty"><span>✓</span><strong>You’re all caught up.</strong><small>No overdue invoices are showing right now.</small></div> : <div className="bc-priority-list">{overdue.slice(0, 4).map((invoice) => <div className="bc-priority-row" key={invoice.id}><span className="bc-customer-avatar">{(invoice.customer_name || "C").slice(0, 1).toUpperCase()}</span><div className="bc-priority-customer"><strong>{invoice.customer_name}</strong><small>{invoice.invoice_number} · {daysUntilDue(invoice.due_date) === null ? "Date unavailable" : `${Math.abs(daysUntilDue(invoice.due_date) || 0)} days overdue`}</small></div><strong className="bc-priority-amount">{formatAmount(Number(invoice.amount), invoice.currency)}</strong><StatusPill value="Overdue"/></div>)}</div>}
              <Link href="/invoices" className="bc-panel-link">Review all invoices ↗</Link>
            </section>

            <section className="bc-insight-panel" id="forecast">
              <span className="bc-insight-kicker">COLLECTION INTELLIGENCE</span><span className="bc-insight-spark">✧</span>
              <h2>More context.<br/><em>Better next steps.</em></h2>
              <p>BillChaser is being upgraded with invoice capture, customer-reply understanding, payment behaviour insights and collection forecasting.</p>
              <div className="bc-insight-features"><span>✓ Invoice context</span><span>✓ Customer history</span><span>✓ Suggested follow-ups</span></div>
              <span className="bc-roadmap-label">FEATURES ROLLING OUT</span>
            </section>
          </div>

          <section className="bc-panel bc-invoice-panel" id="invoices">
            <div className="bc-panel-heading"><div><h2>{searchResult ? "Ledger search results" : "Recent invoices"}</h2><p>{searchResult ? "Matches from the current workspace records." : "A live view of the latest invoices in your workspace."}</p></div><div className="bc-invoice-panel-actions">{searchResult && <button type="button" onClick={() => { setSearchResult(null); setSearchMessage(""); setQuery(""); }}>Clear search</button>}<Link href="/invoices">View all invoices ↗</Link></div></div>
            {loading ? <div className="bc-panel-empty">Loading invoices…</div> : tableRows.length === 0 ? <div className="bc-panel-empty">No matching invoices found.</div> : <div className="bc-table-scroll"><table className="bc-invoice-table"><thead><tr><th>Customer</th><th>Invoice</th><th>Amount</th><th>Due date</th><th>Status</th></tr></thead><tbody>{tableRows.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.customer_name}</strong><small>{invoice.customer_email || "No email address"}</small></td><td>{invoice.invoice_number}</td><td><strong>{formatAmount(Number(invoice.amount), invoice.currency)}</strong></td><td>{invoice.due_date}</td><td><StatusPill value={invoiceStatus(invoice)}/></td></tr>)}</tbody></table></div>}
          </section>

          <footer className="bc-app-footer">BillChaser · Your AI accounts receivable assistant <span><Link href="/pricing">Plans</Link><Link href="/account">Account</Link></span></footer>
        </div>
      </section>
    </main>
  );
}
