"use client";

const previewFrame =
  "overflow-hidden rounded-xl border border-white/10 bg-[#0d0a17] shadow-[0_18px_45px_rgba(0,0,0,0.22)]";

function WindowHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.025] px-4 py-3">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-2 w-2 rounded-full bg-rose-300/70" />
        <span className="h-2 w-2 rounded-full bg-amber-200/70" />
        <span className="h-2 w-2 rounded-full bg-emerald-300/70" />
      </div>
      <span className="text-[10px] font-medium text-white/45">{title}</span>
      <span className="w-8" />
    </div>
  );
}

function InvoicePreview() {
  return (
    <div className={previewFrame}>
      <WindowHeader title="Invoice overview" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] text-white/45">Outstanding balance</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-white">$3,890.00</p>
          </div>
          <span className="rounded-lg border border-violet-300/20 bg-violet-400/10 px-2 py-1 text-[9px] font-semibold text-violet-200">
            3 open
          </span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300" />
        </div>
        <div className="mt-4 space-y-2.5">
          {[
            { id: "INV-1042", client: "Acme Studio", amount: "$1,250", status: "Overdue", tone: "rose" },
            { id: "INV-1043", client: "Northstar Co.", amount: "$840", status: "Due soon", tone: "amber" },
          ].map((invoice) => (
            <div key={invoice.id} className="flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white/85">{invoice.id}</p>
                <p className="mt-0.5 truncate text-[10px] text-white/40">{invoice.client}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] font-semibold text-white/80">{invoice.amount}</p>
                <span className={invoice.tone === "rose" ? "text-[9px] text-rose-300" : "text-[9px] text-amber-200"}>
                  {invoice.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SchedulePreview() {
  const reminders = [
    { timing: "3 days before due", title: "Friendly reminder", detail: "A gentle heads-up", state: "Scheduled" },
    { timing: "On the due date", title: "Payment due", detail: "Due date notification", state: "Scheduled" },
    { timing: "After the due date", title: "Overdue follow-up", detail: "A polite follow-up", state: "Ready" },
  ];

  return (
    <div className={previewFrame}>
      <WindowHeader title="Reminder schedule" />
      <div className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-white/45">Workflow</p>
            <p className="mt-1 text-sm font-semibold text-white">Invoice follow-up</p>
          </div>
          <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[9px] font-semibold text-emerald-200">
            Active
          </span>
        </div>
        <div className="space-y-0">
          {reminders.map((reminder, index) => (
            <div key={reminder.title} className="relative flex gap-3 pb-4 last:pb-0">
              {index < reminders.length - 1 ? (
                <span className="absolute left-[9px] top-5 h-[calc(100%-12px)] w-px bg-violet-300/25" />
              ) : null}
              <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-violet-300/30 bg-violet-500/15 text-[9px] font-bold text-violet-200">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="text-[10px] text-violet-200/75">{reminder.timing}</p>
                  <span className="text-[9px] text-emerald-200/75">{reminder.state}</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-white/85">{reminder.title}</p>
                <p className="mt-0.5 text-[10px] text-white/40">{reminder.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EmailPreview() {
  return (
    <div className={previewFrame}>
      <WindowHeader title="Email preview" />
      <div className="p-4">
        <div className="border-b border-white/[0.08] pb-3">
          <p className="text-[9px] uppercase tracking-[0.14em] text-white/35">Subject</p>
          <p className="mt-1 text-xs font-semibold text-white/90">A quick reminder about INV-1042</p>
          <p className="mt-2 text-[10px] text-white/40">To: accounts@example.com</p>
        </div>
        <div className="py-3">
          <p className="text-xs text-white/75">Hello Acme Studio,</p>
          <p className="mt-2 text-[10px] leading-5 text-white/50">
            This is a friendly reminder that invoice INV-1042 is due. Please let us know if you have any questions.
          </p>
          <div className="mt-3 inline-flex rounded-lg bg-violet-500/20 px-3 py-2 text-[10px] font-semibold text-violet-100">
            View invoice details
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.08] pt-3">
          <span className="text-[9px] text-white/35">BillChaser reminder preview</span>
          <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[9px] text-emerald-200">Ready</span>
        </div>
      </div>
    </div>
  );
}

const features = [
  {
    number: "01",
    label: "INVOICE VISIBILITY",
    title: "Know what needs attention.",
    description: "See outstanding, upcoming and overdue invoices in one organised view.",
    visual: <InvoicePreview />,
  },
  {
    number: "02",
    label: "AUTOMATED FOLLOW-UPS",
    title: "Keep reminders on schedule.",
    description: "Set a reminder sequence and let BillChaser handle the follow-up routine.",
    visual: <SchedulePreview />,
  },
  {
    number: "03",
    label: "PROFESSIONAL EMAILS",
    title: "Make every message clear.",
    description: "Preview polite payment reminders before they reach your customers.",
    visual: <EmailPreview />,
  },
];

export default function ProductVisuals() {
  return (
    <div className="mt-14 grid gap-5 lg:grid-cols-3">
      {features.map((feature) => (
        <article
          key={feature.number}
          className="rounded-2xl border border-white/10 bg-[#151022] p-4 transition duration-300 hover:-translate-y-1 hover:border-violet-400/35 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3 px-1 pb-4">
            <span className="text-[10px] font-bold tracking-[0.16em] text-violet-300">
              {feature.number} / {feature.label}
            </span>
            <span className="rounded-full border border-white/10 px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.12em] text-white/35">
              Product preview
            </span>
          </div>
          {feature.visual}
          <div className="px-1 pb-1 pt-5">
            <h3 className="text-lg font-semibold tracking-tight text-white">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-white/50">{feature.description}</p>
          </div>
        </article>
      ))}
      <p className="text-center text-[10px] text-white/30 lg:col-span-3">
        Illustrative previews with sample information. Your workspace shows your own invoices and customers.
      </p>
    </div>
  );
}
