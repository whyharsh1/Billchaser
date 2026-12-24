"use client";

import { useState } from "react";
import BrandMark from "./BrandMark";

const activities = [
  { dot: "green", title: "Payment recorded for INV-2044", time: "2h ago" },
  { dot: "blue", title: "Reminder queued for Northstar Labs", time: "4h ago" },
  { dot: "amber", title: "Invoice INV-2042 viewed", time: "Yesterday" },
  { dot: "green", title: "Payment received for INV-2041", time: "Dec 10" },
];

export default function ProductVisuals() {
  const [appearance, setAppearance] = useState<"light" | "dark">("light");

  return (
    <section id="product" className="bc2-product-section">
      <div className="bc2-section-heading bc2-product-heading">
        <div>
          <p className="bc2-eyebrow">YOUR RECEIVABLES, AT A GLANCE</p>
          <h2>Effortless invoicing, at a glance.</h2>
          <p className="bc2-section-description">
            Keep invoices, payment status and customer follow-ups together in one clear workspace.
          </p>
        </div>
        <div className="bc2-preview-controls" aria-label="Preview appearance">
          <button type="button" className={appearance === "light" ? "is-selected" : ""} onClick={() => setAppearance("light")} aria-pressed={appearance === "light"}>Light</button>
          <button type="button" className={appearance === "dark" ? "is-selected" : ""} onClick={() => setAppearance("dark")} aria-pressed={appearance === "dark"}>Dark</button>
        </div>
      </div>

      <div className={`bc2-app-window ${appearance === "dark" ? "is-dark" : ""}`}>
        <div className="bc2-window-topbar">
          <div className="bc2-window-dots" aria-hidden="true"><i /><i /><i /></div>
          <div className="bc2-window-title">BillChaser <span>/</span> Overview</div>
          <div className="bc2-window-search">⌕ <span>Search invoices...</span></div>
        </div>

        <div className="bc2-window-body">
          <aside className="bc2-window-sidebar">
            <div className="bc2-window-brand">
              <BrandMark size="sm" className="bc2-window-brand-mark" />
              <span><strong>BillChaser</strong><small>Smart Workspace</small></span>
            </div>
            <div className="bc2-window-side-links">
              <span className="is-active">▦ <b>Overview</b></span>
              <span>▤ <b>Invoices</b><em>2</em></span>
              <span>⌁ <b>Follow-ups</b></span>
              <span>♧ <b>Clients</b></span>
              <span>⚙ <b>Settings</b></span>
            </div>
            <div className="bc2-window-account">
              <BrandMark size="sm" className="bc2-avatar-brand" />
              <span><strong>Your workspace</strong><small>BillChaser account</small></span>
            </div>
          </aside>

          <div className="bc2-window-main">
            <div className="bc2-window-main-heading">
              <div><h3>Overview</h3><p>Your invoice and payment activity.</p></div>
              <span className="bc2-live-pill"><i /> Workspace preview</span>
            </div>

            <div className="bc2-metric-grid">
              <article><small>Collected</small><strong>$33,200</strong><em className="positive">Payments received</em></article>
              <article><small>Outstanding</small><strong>$42,050</strong><em className="warning">4 open invoices</em></article>
              <article><small>Overdue</small><strong>$19,250</strong><em className="negative">2 need attention</em></article>
              <article><small>Avg. days to pay</small><strong>11.4d</strong><em className="blue">Collection metric</em></article>
            </div>

            <div className="bc2-window-lower">
              <article className="bc2-chart-card">
                <div className="bc2-card-heading"><span><strong>Monthly collections</strong><small>Illustrative workspace data</small></span><span className="bc2-chart-legend"><i /> Collected</span></div>
                <svg viewBox="0 0 680 220" role="img" aria-label="Illustrative upward trend in monthly collections">
                  <defs><linearGradient id="bc2Area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1683e8" stopOpacity=".2"/><stop offset="100%" stopColor="#1683e8" stopOpacity="0"/></linearGradient></defs>
                  <path d="M28 166 L140 135 L252 146 L364 103 L476 83 L590 48 L650 38 L650 200 L28 200 Z" fill="url(#bc2Area)"/>
                  <path d="M28 166 L140 135 L252 146 L364 103 L476 83 L590 48 L650 38" fill="none" stroke="#0878df" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                  {[["28","166"],["140","135"],["252","146"],["364","103"],["476","83"],["590","48"],["650","38"]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="5.5" fill="#0878df" />)}
                  {[50,100,150,200].map(y => <line key={y} x1="20" x2="660" y1={y} y2={y} stroke="currentColor" strokeOpacity=".08" strokeDasharray="4 7" />)}
                </svg>
                <div className="bc2-chart-months"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div>
              </article>

              <article className="bc2-activity-card">
                <div className="bc2-card-heading"><strong>Recent activity</strong><span>Sample</span></div>
                <div className="bc2-activity-list">
                  {activities.map((item) => <div className="bc2-activity-item" key={item.title}><i className={item.dot} /><span><strong>{item.title}</strong><small>{item.time}</small></span></div>)}
                </div>
              </article>
            </div>
            <p className="bc2-sample-note">Illustrative interface preview · Sample figures, not customer data</p>
          </div>
        </div>
      </div>
    </section>
  );
}
