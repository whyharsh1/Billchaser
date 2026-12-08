
"use client";


import SponsorBar from "../../components/SponsorBar";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase";

type TemplateType = "before_due" | "due_today" | "overdue";

type EmailTemplate = {
  template_type: TemplateType;
  subject: string;
  body: string;
  enabled: boolean;
};

const defaults: EmailTemplate[] = [
  {
    template_type: "before_due",
    subject: "Friendly payment reminder – {{invoice_number}}",
    body: `Hi {{customer_name}},

This is a friendly reminder that payment for {{invoice_number}} is coming due on {{due_date}}.

Outstanding amount: {{currency}} {{remaining_balance}}

Please arrange payment by the due date.

Thank you,
{{business_name}}`,
    enabled: true,
  },
  {
    template_type: "due_today",
    subject: "Payment due today – {{invoice_number}}",
    body: `Hi {{customer_name}},

This is a reminder that payment for {{invoice_number}} is due today.

Outstanding amount: {{currency}} {{remaining_balance}}

Please arrange payment at your earliest convenience.

Thank you,
{{business_name}}`,
    enabled: true,
  },
  {
    template_type: "overdue",
    subject: "Overdue payment reminder – {{invoice_number}}",
    body: `Hi {{customer_name}},

Our records show that payment for {{invoice_number}} is now overdue.

Due date: {{due_date}}
Outstanding amount: {{currency}} {{remaining_balance}}

Please let us know when we can expect the payment.

Thank you,
{{business_name}}`,
    enabled: true,
  },
];

const labels: Record<TemplateType, { title: string; description: string }> = {
  before_due: {
    title: "Before payment is due",
    description: "A friendly advance reminder before the payment deadline.",
  },
  due_today: {
    title: "Payment due today",
    description: "A polite reminder on the payment due date.",
  },
  overdue: {
    title: "Overdue payment",
    description: "A professional follow-up after the payment deadline.",
  },
};

const placeholders = [
  "{{customer_name}}",
  "{{invoice_number}}",
  "{{amount}}",
  "{{remaining_balance}}",
  "{{currency}}",
  "{{due_date}}",
  "{{business_name}}",
];

export default function EmailManagementPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>(defaults);
  const [selected, setSelected] = useState<TemplateType>("before_due");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

 const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
  let active = true;

  async function loadTemplates() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) {
        throw new Error("Please log in to manage email templates.");
      }

      const { data, error: fetchError } = await supabase
        .from("email_templates")
        .select("template_type, subject, body, enabled")
        .eq("user_id", user.id);

      if (fetchError) throw fetchError;

      if (!active) return;

      const saved = (data || []) as EmailTemplate[];

      setTemplates(
        defaults.map((defaultTemplate) => {
          const existing = saved.find(
            (item) =>
              item.template_type === defaultTemplate.template_type
          );

          return existing
            ? { ...defaultTemplate, ...existing }
            : defaultTemplate;
        })
      );
    } catch (err: any) {
      console.error("Email templates loading :", err);

      if (active) {
        setError(
          err?.message ||
            err?.details ||
            "Unable to load email templates."
        );
      }
    } finally {
      if (active) setLoading(false);
    }
  }

  loadTemplates();

  return () => {
    active = false;
  };
}, [supabase]);

  const current = templates.find(
    (template) => template.template_type === selected
  )!;

  function updateCurrent(field: "subject" | "body" | "enabled", value: string | boolean) {
    setTemplates((previous) =>
      previous.map((template) =>
        template.template_type === selected
          ? { ...template, [field]: value }
          : template
      )
    );
    setMessage("");
    setError("");
  }

  async function saveTemplate() {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      if (!current.subject.trim() || !current.body.trim()) {
        throw new Error("Subject and message cannot be empty.");
      }

      const { error: saveError } = await supabase
        .from("email_templates")
        .upsert(
          {
            user_id: user.id,
            template_type: current.template_type,
            subject: current.subject.trim(),
            body: current.body.trim(),
            enabled: current.enabled,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,template_type" }
        );

      if (saveError) throw saveError;

      setMessage("Template saved successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save this template."
      );
    } finally {
      setSaving(false);
    }
  }

  function previewText(value: string) {
    const sample: Record<string, string> = {
      "{{customer_name}}": "Alex Morgan",
      "{{invoice_number}}": "INV-1001",
      "{{amount}}": "500.00",
      "{{remaining_balance}}": "350.00",
      "{{currency}}": "USD",
      "{{due_date}}": "December 15, 2026",
      "{{business_name}}": "Your Business",
    };

    return Object.entries(sample).reduce(
      (result, [key, replacement]) =>
        result.split(key).join(replacement),
      value
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#17042d] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="pointer-events-none absolute -left-40 -top-32 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute -right-40 top-40 h-[450px] w-[450px] rounded-full bg-fuchsia-600/15 blur-[150px]" />

      <div className="relative mx-auto max-w-7xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-violet-300/15 pb-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8b20f5] text-3xl font-black">
              B
            </span>
            <span className="text-2xl font-black">
              BillChaser<span className="text-violet-300">.</span>
            </span>
          </Link>

          <nav className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl border border-violet-300/20 px-4 py-2.5 text-sm font-semibold"
            >
              Dashboard
            </Link>
            <Link
              href="/settings/reminders"
              className="rounded-xl border border-violet-300/20 px-4 py-2.5 text-sm font-semibold"
            >
              Reminder Settings
            </Link>
            <Link
              href="/sponsors"
              className="rounded-xl border border-violet-300/20 px-4 py-2.5 text-sm font-semibold"
            >
              Sponsors
            </Link>
          </nav>
        </header>

        <SponsorBar />

        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-300">
            Communication
          </p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            Email Management
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-violet-100/55">
            Customize the messages BillChaser sends to customers about
            upcoming, due and overdue payments.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border border-violet-300/15 bg-[#240b42] p-10 text-center text-violet-200">
            Loading your email templates...
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048] to-[#1c0734] p-4">
              <p className="px-3 py-3 text-xs font-bold uppercase tracking-widest text-violet-200/45">
                Your templates
              </p>

              {defaults.map((template) => {
                const active = selected === template.template_type;
                const savedTemplate = templates.find(
                  (item) => item.template_type === template.template_type
                )!;

                return (
                  <button
                    key={template.template_type}
                    type="button"
                    onClick={() => {
                      setSelected(template.template_type);
                      setMessage("");
                      setError("");
                    }}
                    className={`mb-2 w-full rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-violet-400/40 bg-violet-500/20"
                        : "border-transparent bg-white/[0.03] hover:bg-white/[0.07]"
                    }`}
                  >
                    <span className="block font-bold">
                      {labels[template.template_type].title}
                    </span>
                    <span className="mt-2 block text-xs text-violet-100/45">
                      {savedTemplate.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </button>
                );
              })}

              <p className="mt-5 px-3 text-xs leading-5 text-violet-100/40">
                Each template is saved separately to your account.
              </p>
            </aside>

            <section className="space-y-6">
              <div className="rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/95 to-[#1c0734]/95 p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold">
                      {labels[selected].title}
                    </h2>
                    <p className="mt-2 text-sm text-violet-100/50">
                      {labels[selected].description}
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-violet-300/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={current.enabled}
                      onChange={(e) =>
                        updateCurrent("enabled", e.target.checked)
                      }
                      className="h-4 w-4 accent-violet-500"
                    />
                    Enabled
                  </label>
                </div>

                <div className="mt-7">
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Email subject
                  </label>
                  <input
                    value={current.subject}
                    onChange={(e) =>
                      updateCurrent("subject", e.target.value)
                    }
                    maxLength={200}
                    className="w-full rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-3 text-white outline-none focus:border-violet-400"
                    placeholder="Enter your email subject"
                  />
                </div>

                <div className="mt-6">
                  <label className="mb-2 block text-sm font-semibold text-violet-100">
                    Email message
                  </label>
                  <textarea
                    rows={13}
                    value={current.body}
                    onChange={(e) => updateCurrent("body", e.target.value)}
                    maxLength={10000}
                    className="w-full resize-y rounded-xl border border-violet-300/20 bg-[#17042d] px-4 py-4 text-sm leading-7 text-white outline-none focus:border-violet-400"
                    placeholder="Write your reminder email..."
                  />
                  <p className="mt-2 text-right text-xs text-violet-100/35">
                    {current.body.length}/10,000 characters
                  </p>
                </div>

                <div className="mt-6 rounded-2xl border border-violet-300/15 bg-[#17042d]/70 p-5">
                  <h3 className="font-bold">Available placeholders</h3>
                  <p className="mt-1 text-xs text-violet-100/45">
                    These will be replaced with actual payment information when
                    an email is sent.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {placeholders.map((placeholder) => (
                      <button
                        key={placeholder}
                        type="button"
                        onClick={() =>
                          updateCurrent(
                            "body",
                            current.body + placeholder
                          )
                        }
                        className="rounded-lg border border-violet-300/20 bg-violet-500/10 px-3 py-2 font-mono text-xs text-violet-200 hover:bg-violet-500/20"
                      >
                        {placeholder}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-violet-100/35">
                    Click a placeholder to add it to the end of your message.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={saveTemplate}
                  disabled={saving}
                  className="mt-7 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
                >
                  {saving ? "Saving..." : "Save Template →"}
                </button>
              </div>

              <div className="rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#2b1048]/80 to-[#1c0734]/80 p-6 sm:p-8">
                <div className="mb-5">
                  <h2 className="text-xl font-bold">Live Preview</h2>
                  <p className="mt-1 text-sm text-violet-100/45">
                    Example of how your email message will look.
                  </p>
                </div>

                <div className="rounded-2xl border border-violet-300/15 bg-white p-6 text-slate-800 sm:p-8">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Email subject
                  </p>
                  <p className="mt-2 border-b border-slate-200 pb-5 font-bold">
                    {previewText(current.subject)}
                  </p>
                  <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                    {previewText(current.body)}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        <footer className="py-9 text-center text-xs text-violet-100/35">
          BillChaser — Stop Chasing Payments. Start Getting Paid.
        </footer>
      </div>
    </main>
  );
}
