import Link from "next/link";

const siteUrl = "https://www.billchaser.net";
const pageUrl = `${siteUrl}/resources/how-to-remind-clients-about-unpaid-invoices`;

const articleStructuredData = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Overdue Invoice Follow-Up: A Practical Timeline and Email Templates",
  description:
    "A practical overdue invoice follow-up timeline, with professional email examples and advice for handling late, partial or disputed payments.",
  mainEntityOfPage: pageUrl,
  author: {
    "@type": "Organization",
    name: "BillChaser",
    url: siteUrl,
  },
  publisher: {
    "@type": "Organization",
    name: "BillChaser",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: `${siteUrl}/billchaser-mascot.webp`,
    },
  },
};

const templates = [
  {
    title: "1. A friendly reminder before the due date",
    body: `Subject: A quick reminder: invoice [invoice number]

Hi [client name],

I hope you're doing well. This is a friendly reminder that invoice [invoice number] for [amount] is due on [due date].

I've included the invoice for reference. Please let me know if you have any questions or need anything from my side.

Thanks,
[your name]`,
  },
  {
    title: "2. A polite follow-up after the due date",
    body: `Subject: Follow-up on invoice [invoice number]

Hi [client name],

I'm following up on invoice [invoice number] for [amount], which was due on [due date]. It may have slipped through the cracks, so I'm sharing it again for convenience.

Could you let me know when I can expect the payment? If you've already sent it, please disregard this note and thank you.

Best,
[your name]`,
  },
  {
    title: "3. A firmer second follow-up",
    body: `Subject: Second follow-up: invoice [invoice number]

Hi [client name],

I'm checking in again because invoice [invoice number] for [amount] is still showing as outstanding in my records.

Please confirm the expected payment date, or let me know if there is an issue with the invoice that I can help resolve.

Thank you,
[your name]`,
  },
  {
    title: "4. A reminder when a partial payment was received",
    body: `Subject: Remaining balance on invoice [invoice number]

Hi [client name],

Thank you for the payment of [amount received] toward invoice [invoice number]. Our records show a remaining balance of [remaining amount].

I've attached the updated invoice details for reference. Could you please confirm when the balance is expected?

Thanks,
[your name]`,
  },
];

export default function UnpaidInvoiceGuidePage() {
  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#24212b]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            BillChaser<span className="text-violet-600">.</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/pricing" className="hover:text-violet-700">Pricing</Link>
            <Link href="/signup" className="rounded-full bg-violet-700 px-4 py-2 text-white hover:bg-violet-800">Get started</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
        <div className="mb-8 text-sm font-semibold text-violet-700">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="px-2 text-gray-400">/</span>
          <span>Guides</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-700">INVOICE FOLLOW-UP GUIDE</p>
        <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          Overdue Invoice Follow-Up: A Professional Timeline and Email Templates
        </h1>
        <p className="mt-6 text-lg leading-8 text-gray-600">
          An overdue invoice needs a clear, consistent follow-up—not a stream of repeated messages. This guide explains what to check before contacting a client, when to send each follow-up and how to keep the conversation professional while asking for a payment date. Use the editable email examples to adapt your message to the situation.
        </p>
        <p className="mt-4 text-sm text-gray-500">A practical guide for freelancers, consultants and small businesses.</p>

        <div className="my-10 rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">In this guide</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-700">
            <li><a href="#timing" className="underline decoration-violet-300 underline-offset-4">When to send an invoice reminder</a></li>
            <li><a href="#overdue-timeline" className="underline decoration-violet-300 underline-offset-4">A practical overdue invoice follow-up timeline</a></li>
            <li><a href="#include" className="underline decoration-violet-300 underline-offset-4">What every reminder should include</a></li>
            <li><a href="#templates" className="underline decoration-violet-300 underline-offset-4">Four payment reminder email templates</a></li>
            <li><a href="#automation" className="underline decoration-violet-300 underline-offset-4">How to manage follow-ups consistently</a></li>
          </ul>
        </div>

        <section id="timing" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">When should you send an invoice reminder?</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Use the payment terms in your agreement as the starting point. A simple schedule is easier for clients to understand and easier for you to maintain. Adjust it to your industry, contract and relationship rather than treating any schedule as a universal rule.
          </p>
          <ul className="mt-5 space-y-4">
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <strong>Before the due date:</strong> Send a short courtesy reminder a few days before payment is due, especially for larger invoices or clients with a regular payment cycle.
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <strong>On the due date:</strong> If appropriate for your agreed terms, send a concise note with the invoice number, amount and due date.
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <strong>After the due date:</strong> Start with a polite check-in. If there is no response, follow up again after a reasonable interval and make the requested next action explicit.
            </li>
          </ul>
          <p className="mt-5 leading-8 text-gray-700">
            Avoid sending repeated messages close together. Check the payment status before each follow-up, respect any promised payment date, and pause reminders when a client raises a genuine dispute.
          </p>
        </section>


        <section id="overdue-timeline" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">A practical overdue invoice follow-up timeline</h2>
          <p className="mt-4 leading-8 text-gray-700">
            The right cadence depends on the payment terms, invoice value and customer relationship. The timeline below is an example to adapt—not a legal rule or a requirement to contact every customer on each day.
          </p>
          <ol className="mt-5 space-y-4">
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">1–3 days overdue: send a courteous first follow-up</h3>
              <p className="mt-2 leading-7 text-gray-700">Confirm the invoice number, original due date and outstanding balance. Reattach the invoice or provide a secure link, and ask whether the client needs any information to process it.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">7–14 days overdue: ask for a payment date</h3>
              <p className="mt-2 leading-7 text-gray-700">Refer to the earlier message, state the amount still due and ask the customer to confirm when payment will be made. If there is a processing issue, agree on the next action and record it.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">Around 21–30 days overdue: move to a direct conversation</h3>
              <p className="mt-2 leading-7 text-gray-700">If email follow-ups have not resolved the issue, consider a brief phone call or a more direct written request. Keep a record of what was discussed and any payment commitment.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">Beyond 30 days: review the agreement and decide the next step</h3>
              <p className="mt-2 leading-7 text-gray-700">Check your contract, payment terms and applicable local rules before considering late fees, a formal demand or third-party recovery. Do not add charges or make legal threats unless you have a valid contractual and legal basis.</p>
            </li>
          </ol>
          <p className="mt-5 leading-8 text-gray-700">
            At every stage, pause routine reminders if the customer disputes the invoice, requests a statement or confirms that payment has been made. Verify the bank or payment record before marking an invoice paid.
          </p>
        </section>

        <section id="include" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">What should an invoice reminder include?</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Make the email easy to act on. Include the invoice number, original amount, due date, current outstanding balance and a copy or link to the invoice. If you accept a particular payment method, explain the next step clearly. Keep the subject line specific and the message short.
          </p>
          <p className="mt-4 leading-8 text-gray-700">
            Check your records before sending. If the client has paid part of the invoice, state the remaining balance rather than asking for the original total. If payment has already been made, acknowledge it and stop further reminders.
          </p>
        </section>

        <section id="templates" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Payment reminder email templates</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Replace the bracketed details and adapt the tone to your client relationship and payment terms.
          </p>
          <div className="mt-6 space-y-5">
            {templates.map((template) => (
              <section key={template.title} className="overflow-hidden rounded-2xl border border-black/10 bg-white">
                <h3 className="border-b border-black/5 px-5 py-4 font-bold">{template.title}</h3>
                <pre className="whitespace-pre-wrap break-words px-5 py-5 font-sans text-sm leading-7 text-gray-700">{template.body}</pre>
              </section>
            ))}
          </div>
        </section>

        <section id="automation" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">How to manage invoice follow-ups consistently</h2>
          <p className="mt-4 leading-8 text-gray-700">
            A spreadsheet and calendar can work when you have only a few invoices. As the number grows, it becomes harder to remember which customer was contacted, when the next reminder is due and whether a payment has changed the outstanding balance.
          </p>
          <p className="mt-4 leading-8 text-gray-700">
            Invoice reminder software can help centralize invoice status, schedule follow-up emails and keep a history of reminder activity. Choose a tool that lets you control the timing and wording, review payment status and avoid chasing invoices that have already been settled.
          </p>
          <div className="mt-7 rounded-2xl bg-[#21143b] p-7 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">BILLCHASER</p>
            <h3 className="mt-3 text-2xl font-extrabold">Spend less time remembering who to follow up with.</h3>
            <p className="mt-3 leading-7 text-white/75">
              BillChaser helps you organize invoices, track payment status and schedule polite email reminders. Review the workflow and plans before getting started.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#21143b] hover:bg-violet-100">Create an account</Link>
              <Link href="/pricing" className="rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">View pricing</Link>
            </div>
          </div>
        </section>

        <section className="mt-12 border-t border-black/10 pt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">A final checklist before you send</h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-gray-700">
            <li>Confirm the invoice is still unpaid and verify the outstanding balance.</li>
            <li>Use the payment terms agreed with the client.</li>
            <li>Keep the message courteous, specific and easy to act on.</li>
            <li>Attach or link the invoice so the client can find it quickly.</li>
            <li>Record the follow-up and pause further messages when payment or a dispute is confirmed.</li>
          </ul>
        </section>

        <section className="mt-12 border-t border-black/10 pt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Related invoice follow-up guides</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-violet-800">
            <li><Link href="/resources/how-to-automate-invoice-reminders" className="underline decoration-violet-300 underline-offset-4">How to automate invoice reminders for a small business</Link></li>
            <li><Link href="/resources/manual-vs-automated-invoice-reminders" className="underline decoration-violet-300 underline-offset-4">Manual vs automated invoice reminders: compare the workflows</Link></li>
          </ul>
        </section>
      </article>

      <footer className="border-t border-black/5 bg-white px-5 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} BillChaser. <Link href="/" className="font-semibold text-violet-700 hover:underline">Back to home</Link>
      </footer>
    </main>
  );
}
