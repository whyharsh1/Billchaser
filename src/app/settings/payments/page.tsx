"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

type Integration = {
  id: string;
  provider: "stripe" | "razorpay";
  display_name: string;
  is_active: boolean;
  has_webhook_secret?: boolean;
  created_at: string;
};

export default function PaymentIntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [provider, setProvider] = useState<"stripe" | "razorpay">("razorpay");
  const [displayName, setDisplayName] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please log in again.");
      const response = await fetch("/api/payment-integrations", { headers: { Authorization: `Bearer ${session.access_token}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load integrations.");
      const items = (result.integrations || []) as Integration[];
      setIntegrations(items);
      const pendingSetup = items.find((item) => !item.is_active && !item.has_webhook_secret);
      if (pendingSetup) {
        setProvider(pendingSetup.provider);
        setDisplayName(pendingSetup.display_name);
        setWebhookUrl(`${window.location.origin}/api/webhooks/payments/${pendingSetup.id}`);
      } else {
        setWebhookUrl("");
        const availableProvider = (["razorpay", "stripe"] as const).find(
          (candidate) => !items.some((item) => item.provider === candidate && item.is_active)
        );
        if (availableProvider) setProvider(availableProvider);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load integrations.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function connect(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage(""); setWebhookUrl("");
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please log in again.");
      const response = await fetch("/api/payment-integrations", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ provider, displayName, webhookSecret: webhookUrl ? webhookSecret : "" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to connect provider.");
      setWebhookUrl(result.webhookUrl);
      if (result.needsSecret) {
        setMessage("Webhook URL created. Add it in your provider dashboard, select the required event, then paste the signing secret here.");
      } else {
        setWebhookSecret("");
        setMessage("Payment provider connected. Signed payment events can now update invoices.");
      }
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect provider.");
    } finally { setSaving(false); }
  }

  async function disconnect(id: string) {
    if (!window.confirm("Disconnect this payment account? New webhooks will no longer update invoices.")) return;
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Please log in again.");
      const response = await fetch("/api/payment-integrations?id=" + encodeURIComponent(id), {
        method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to disconnect.");
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to disconnect."); }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb] px-4 py-8 text-[#141a29] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div><Link href="/settings" className="text-sm text-[#5264aa]">← Settings</Link><p className="mt-4 text-xs font-bold uppercase tracking-[.18em] text-[#5369c1]">Payment synchronisation</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Connect your payment account</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6c7484]">Connect the account where your customers pay you. BillChaser listens for successful payments, records partial payments and stops reminders when the invoice is fully paid.</p></div>
        </header>

        <section className="rounded-2xl border border-[#e5e8ef] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold">Add a payment provider</h2>
          <p className="mt-1 text-sm text-[#778092]">Supported in this first version: Stripe and Razorpay. BillChaser connects by webhook, not by taking your payment API secret key. You stay in control of your provider account and money.</p>
          <form onSubmit={connect} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Provider
                <select value={provider} disabled={Boolean(webhookUrl)} onChange={(e) => { setProvider(e.target.value as "stripe" | "razorpay"); setDisplayName(""); }} className="mt-2 w-full rounded-xl border border-[#dfe3ec] bg-white px-3 py-3 text-sm disabled:bg-[#f2f4f8]">
                  <option value="razorpay">Razorpay</option><option value="stripe">Stripe</option>
                </select>
              </label>
              <label className="block text-sm font-medium">Account label (optional)
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="My business account" className="mt-2 w-full rounded-xl border border-[#dfe3ec] px-3 py-3 text-sm"/>
              </label>
            </div>
            {webhookUrl ? (
              <label className="block text-sm font-medium">Webhook signing secret
                <input value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} type="password" required autoComplete="new-password" placeholder={provider === "stripe" ? "whsec_..." : "Razorpay webhook secret"} className="mt-2 w-full rounded-xl border border-[#dfe3ec] px-3 py-3 text-sm"/>
                <span className="mt-2 block text-xs leading-5 text-[#818999]">Paste the signing secret generated by your provider after registering the webhook URL. It is encrypted before storage and never displayed again.</span>
              </label>
            ) : null}
            <button disabled={saving} className="rounded-xl bg-[#1b48e8] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Saving connection..." : webhookUrl ? "Enable payment sync" : "Generate webhook URL"}</button>
          </form>
          {webhookUrl ? <div className="mt-6 rounded-xl border border-[#cad7ff] bg-[#f4f7ff] p-4"><p className="text-sm font-semibold text-[#253a78]">Add this webhook endpoint in your payment provider</p><code className="mt-3 block break-all rounded-lg bg-white p-3 text-xs text-[#26334f]">{webhookUrl}</code><button type="button" onClick={() => void navigator.clipboard.writeText(webhookUrl)} className="mt-3 rounded-lg border border-[#ccd5ee] px-3 py-2 text-xs font-semibold text-[#3c4f83]">Copy webhook URL</button><p className="mt-3 text-xs leading-5 text-[#6e7890]">{provider === "stripe" ? "In Stripe Developers → Webhooks, add this endpoint and subscribe to payment_intent.succeeded. Copy the endpoint signing secret and enter it above (or replace the existing secret if you created a new endpoint)." : "In Razorpay Account & Settings → Webhooks, add this endpoint and subscribe to payment.captured. Use the same webhook secret you entered above."}</p></div> : null}
        </section>

        <section className="mt-6 rounded-2xl border border-[#e5e8ef] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Connected accounts</h2>
          {loading ? <p className="mt-4 text-sm text-[#788193]">Loading connections…</p> : integrations.length === 0 ? <p className="mt-4 text-sm text-[#788193]">No payment accounts connected yet.</p> : <div className="mt-4 divide-y divide-[#edf0f5]">{integrations.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-semibold">{item.display_name}</p><p className="mt-1 text-xs capitalize text-[#788193]">{item.provider} · {item.is_active ? "Connected" : item.has_webhook_secret ? "Disconnected" : "Webhook setup pending"}</p></div>{item.is_active ? <button type="button" onClick={() => void disconnect(item.id)} className="rounded-lg border border-[#e5caca] px-3 py-2 text-xs font-semibold text-[#a44747]">Disconnect</button> : <span className="text-xs text-[#9a7280]">Inactive</span>}</div>)}</div>}
        </section>

        <section className="mt-6 rounded-2xl border border-[#e5e8ef] bg-white p-6 text-sm leading-6 text-[#6b7484]">
          <h2 className="font-semibold text-[#1d2638]">How payment matching works</h2>
          <p className="mt-2">For the safest matching, include the BillChaser invoice ID or invoice number in the payment's metadata (Stripe) or notes (Razorpay). If there is no reference, BillChaser only auto-matches when exactly one open invoice exists for the payer email and currency. Ambiguous payments are not applied automatically.</p>
          <p className="mt-2">BillChaser records every captured payment once. Multiple successful payments can accumulate against one invoice. The invoice stays Partially Paid until the total received reaches the invoice amount; then it becomes Paid and automatic reminders stop.</p>
        </section>
        {message ? <p role="status" className="mt-4 rounded-xl bg-white p-4 text-sm text-[#53627b]">{message}</p> : null}
      </div>
    </main>
  );
}
