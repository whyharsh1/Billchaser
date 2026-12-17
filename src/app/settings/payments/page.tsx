"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

type GatewayConnection = {
  id: string;
  provider: "razorpay";
  accountLabel: string;
  keyIdMasked: string;
  enabled: boolean;
  webhookUrl: string;
  createdAt: string;
};

export default function PaymentIntegrationsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [connection, setConnection] = useState<GatewayConnection | null>(null);
  const [accountLabel, setAccountLabel] = useState("My Razorpay account");
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || "";
  }, [supabase]);

  const loadConnection = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");

      const response = await fetch("/api/payment-gateway", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load payment integrations.");

      setConnection(result.connection || null);
      if (result.connection?.accountLabel) setAccountLabel(result.connection.accountLabel);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load payment integrations.");
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    void loadConnection();
  }, [loadConnection]);

  async function saveConnection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");

      const response = await fetch("/api/payment-gateway", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider: "razorpay",
          accountLabel,
          keyId,
          keySecret,
          webhookSecret,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to connect Razorpay.");

      setConnection(result.connection);
      setKeySecret("");
      setWebhookSecret("");
      setMessage("Razorpay credentials saved. Now add the webhook URL to your Razorpay dashboard.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to connect Razorpay.");
    } finally {
      setSaving(false);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect Razorpay? New Razorpay payment links will stop working until you reconnect.")) return;

    setDisconnecting(true);
    setError("");
    setMessage("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Please log in again.");

      const response = await fetch("/api/payment-gateway", {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to disconnect Razorpay.");

      setConnection(null);
      setKeyId("");
      setKeySecret("");
      setWebhookSecret("");
      setMessage("Razorpay disconnected.");
    } catch (disconnectError) {
      setError(disconnectError instanceof Error ? disconnectError.message : "Unable to disconnect Razorpay.");
    } finally {
      setDisconnecting(false);
    }
  }

  async function copyWebhookUrl() {
    if (!connection?.webhookUrl) return;
    try {
      await navigator.clipboard.writeText(connection.webhookUrl);
      setMessage("Webhook URL copied.");
    } catch {
      setError("Could not copy automatically. Select and copy the webhook URL.");
    }
  }

  const keyMode = keyId.startsWith("rzp_test_")
    ? "Test mode credentials"
    : keyId.startsWith("rzp_live_")
      ? "Live mode credentials"
      : "";

  return (
    <main className="min-h-screen bg-[#17042d] px-4 py-7 text-white sm:px-7 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-300/15 pb-6">
          <div>
            <Link href="/settings" className="text-xs font-semibold text-violet-200/60 hover:text-white">← Settings</Link>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Payment integrations</h1>
            <p className="mt-2 text-sm text-violet-100/55">Connect your own payment account so BillChaser can reconcile payments.</p>
          </div>
          <Link href="/invoices" className="rounded-xl border border-violet-300/20 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-violet-100/80 hover:bg-white/[0.08]">Invoices</Link>
        </header>

        {error ? <div role="alert" className="mt-6 rounded-xl border border-rose-300/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div> : null}
        {message ? <div role="status" className="mt-6 rounded-xl border border-emerald-300/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{message}</div> : null}

        <section className="mt-8 rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">First supported gateway</p>
              <h2 className="mt-2 text-2xl font-bold">Razorpay</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-violet-100/55">
                Connect your own Razorpay account. BillChaser creates payment links for your invoices and records each captured instalment from signed webhooks.
              </p>
            </div>
            <span className="rounded-xl border border-violet-300/20 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200">Per-freelancer account</span>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-violet-100/50">Checking connection…</p>
          ) : connection ? (
            <div className="mt-6 rounded-2xl border border-emerald-300/20 bg-emerald-500/[0.07] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-white">{connection.accountLabel}</p>
                  <p className="mt-1 text-xs text-violet-100/55">Key ID: {connection.keyIdMasked}</p>
                  <span className="mt-3 inline-flex rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">Connected · {connection.enabled ? "Enabled" : "Disabled"}</span>
                </div>
                <button type="button" onClick={disconnect} disabled={disconnecting} className="rounded-xl border border-rose-300/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/10 disabled:opacity-50">
                  {disconnecting ? "Disconnecting…" : "Disconnect"}
                </button>
              </div>
              <div className="mt-5 border-t border-white/10 pt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-violet-200/70">Webhook endpoint</p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input readOnly value={connection.webhookUrl} className="min-w-0 flex-1 rounded-xl border border-violet-300/15 bg-[#17042d] px-3 py-3 text-xs text-violet-100/80" />
                  <button type="button" onClick={copyWebhookUrl} className="rounded-xl bg-white px-4 py-3 text-xs font-bold text-[#180c35] hover:bg-violet-100">Copy URL</button>
                </div>
                <p className="mt-3 text-xs leading-5 text-violet-100/55">In Razorpay Dashboard → Account & Settings → Webhooks, add this URL and use the same Webhook Secret you entered here.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["payment_link.paid", "payment_link.partially_paid", "invoice.paid", "invoice.partially_paid"].map((event) => (
                    <span key={event} className="rounded-full border border-violet-300/15 bg-white/[0.04] px-3 py-1.5 text-[10px] text-violet-100/75">{event}</span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <form onSubmit={saveConnection} className="mt-7 space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-violet-100/75">Connection name</label>
              <input value={accountLabel} onChange={(event) => setAccountLabel(event.target.value)} maxLength={80} className="w-full rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" placeholder="My Razorpay account" />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold text-violet-100/75">Razorpay Key ID</label>
              <input value={keyId} onChange={(event) => setKeyId(event.target.value)} required autoComplete="off" spellCheck={false} className="w-full rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" placeholder="rzp_test_..." />
              {keyMode ? <p className="mt-2 text-xs text-emerald-200">{keyMode}</p> : null}
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold text-violet-100/75">Razorpay Key Secret</label>
              <input type="password" value={keySecret} onChange={(event) => setKeySecret(event.target.value)} required autoComplete="new-password" className="w-full rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" placeholder="Paste the API Key Secret" />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold text-violet-100/75">Razorpay Webhook Secret</label>
              <input type="password" value={webhookSecret} onChange={(event) => setWebhookSecret(event.target.value)} required autoComplete="new-password" className="w-full rounded-xl border border-violet-300/20 bg-[#1b0833] px-4 py-3 text-sm text-white outline-none focus:border-violet-400" placeholder="The secret you set when creating the webhook" />
            </div>
            <div className="rounded-xl border border-amber-300/15 bg-amber-400/[0.06] p-4 text-xs leading-5 text-amber-100/70">
              Credentials are encrypted before they are stored. They are never displayed again after saving. Configure the webhook in Razorpay as well; entering API keys alone cannot deliver payment events.
            </div>
            <button type="submit" disabled={saving} className="w-full rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-50">
              {saving ? "Saving securely…" : connection ? "Update Razorpay connection" : "Connect Razorpay"}
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl border border-violet-300/10 bg-white/[0.03] p-5 text-xs leading-6 text-violet-100/55">
          <strong className="text-violet-100">How partial payments work:</strong> each captured Razorpay payment is added as a separate payment record. A fully paid invoice is marked Paid and reminders stop. A partially paid invoice keeps its outstanding balance, and the reminder email uses that remaining amount.
        </section>
      </div>
    </main>
  );
}
