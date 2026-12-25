import Link from "next/link";

const siteUrl = "https://www.billchaser.net";
const pageUrl = `${siteUrl}/resources/how-to-automate-invoice-reminders`;

const articleStructuredData = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "How to Automate Invoice Reminders for a Small Business",
  description:
    "A practical guide to setting up invoice reminder automation, choosing a schedule, checking payment status and managing follow-ups.",
  mainEntityOfPage: pageUrl,
  author: { "@type": "Organization", name: "BillChaser", url: siteUrl },
  publisher: {
    "@type": "Organization",
    name: "BillChaser",
    url: siteUrl,
    logo: { "@type": "ImageObject", url: `${siteUrl}/billchaser-mascot.webp` },
  },
};

export default function AutomateInvoiceRemindersPage() {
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
          <Link href="/resources/how-to-remind-clients-about-unpaid-invoices" className="hover:underline">Guides</Link>
          <span className="px-2 text-gray-400">/</span>
          <span>Automation</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-700">INVOICE WORKFLOW GUIDE</p>
        <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          How to Automate Invoice Reminders for a Small Business
        </h1>
        <p className="mt-6 text-lg leading-8 text-gray-600">
          Automating invoice reminders can reduce repetitive follow-up work and make payment communication more consistent. The key is to build a workflow that checks the invoice status, sends messages at sensible intervals and stops when action is no longer needed.
        </p>
        <p className="mt-4 text-sm text-gray-500">A practical guide for small businesses, freelancers and independent professionals.</p>

        <div className="my-10 rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">In this guide</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-gray-700">
            <li><a href="#why" className="underline decoration-violet-300 underline-offset-4">Why automate invoice reminders?</a></li>
            <li><a href="#workflow" className="underline decoration-violet-300 underline-offset-4">The five parts of a reliable workflow</a></li>
            <li><a href="#schedule" className="underline decoration-violet-300 underline-offset-4">A practical reminder schedule</a></li>
            <li><a href="#payments" className="underline decoration-violet-300 underline-offset-4">Handling paid and partially paid invoices</a></li>
            <li><a href="#choose" className="underline decoration-violet-300 underline-offset-4">Choosing invoice reminder software</a></li>
          </ul>
        </div>

        <section id="why" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Why automate invoice reminders?</h2>
          <p className="mt-4 leading-8 text-gray-700">
            When you manage invoices manually, every due date creates another task: check the balance, find the right contact, write a message and remember when to follow up again. With a growing customer list, it is easy to miss an invoice or send a reminder after a customer has already paid.
          </p>
          <p className="mt-4 leading-8 text-gray-700">
            A reminder workflow moves routine tasks into a repeatable process. It can help you apply the same payment terms to each invoice, keep a record of messages and spend less time maintaining calendar alerts. Automation does not replace good judgement: disputed invoices, unusual arrangements and sensitive client conversations still need human attention.
          </p>
        </section>

        <section id="workflow" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">The five parts of a reliable invoice reminder workflow</h2>
          <ol className="mt-5 space-y-5">
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">1. Keep accurate invoice details</h3>
              <p className="mt-2 leading-7 text-gray-700">Record the invoice number, customer contact, issue date, due date, total amount, currency and current amount outstanding. Make sure the contact is authorized to receive billing messages.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">2. Define the reminder rules</h3>
              <p className="mt-2 leading-7 text-gray-700">Choose when a reminder should be sent relative to the due date. Base the schedule on your contract, customer expectations and local requirements rather than sending messages at arbitrary intervals.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">3. Use clear, professional email copy</h3>
              <p className="mt-2 leading-7 text-gray-700">Include the invoice reference, amount due, due date and a clear next step. Keep the tone respectful. A reminder should make it easy for the recipient to identify the invoice and respond.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">4. Check payment status before sending</h3>
              <p className="mt-2 leading-7 text-gray-700">A reminder system should use current payment information. Stop reminders for settled invoices and calculate the remaining balance correctly when only part of an invoice has been paid.</p>
            </li>
            <li className="rounded-xl border border-black/5 bg-white p-5">
              <h3 className="font-bold">5. Keep an activity history</h3>
              <p className="mt-2 leading-7 text-gray-700">Record when each reminder was sent and to whom. A history helps you avoid duplicate messages, answer customer questions and see which invoices still need attention.</p>
            </li>
          </ol>
        </section>

        <section id="schedule" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">A practical invoice reminder schedule</h2>
          <p className="mt-4 leading-8 text-gray-700">
            There is no single schedule that fits every business. Start with the payment terms in your agreement and adjust based on the invoice value, customer relationship and normal payment cycle. For example, a business might use this sequence:
          </p>
          <div className="mt-5 space-y-3">
            <div className="rounded-xl border border-black/5 bg-white p-5">
              <strong>Before the due date:</strong>
              <p className="mt-2 leading-7 text-gray-700">Send a courtesy note a few days before the deadline. Confirm the due date and include the invoice for easy reference.</p>
            </div>
            <div className="rounded-xl border border-black/5 bg-white p-5">
              <strong>On the due date:</strong>
              <p className="mt-2 leading-7 text-gray-700">If it suits your terms, send a short reminder that payment is due. Avoid wording that implies the invoice is overdue before the deadline has passed.</p>
            </div>
            <div className="rounded-xl border border-black/5 bg-white p-5">
              <strong>After the due date:</strong>
              <p className="mt-2 leading-7 text-gray-700">Send a polite overdue follow-up after a reasonable grace period. Ask the customer to confirm the expected payment date or raise any issue with the invoice.</p>
            </div>
            <div className="rounded-xl border border-black/5 bg-white p-5">
              <strong>Further follow-up:</strong>
              <p className="mt-2 leading-7 text-gray-700">If the invoice remains unpaid and there is no response, send another measured follow-up. Review the account before escalating or changing the tone.</p>
            </div>
          </div>
          <p className="mt-5 leading-8 text-gray-700">
            Set a sending window that respects the recipient's local business hours and your own communication policy. Avoid excessive frequency, weekends or public holidays where they are inappropriate, and repeated messages while a payment promise or dispute is being handled.
          </p>
        </section>

        <section id="payments" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">How should automation handle paid and partially paid invoices?</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Payment status is one of the most important safeguards in reminder automation. Before sending, compare the amount received with the invoice total and determine the current outstanding balance.
          </p>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-gray-700">
            <li><strong>Paid in full:</strong> Mark the invoice as paid and stop future reminders.</li>
            <li><strong>Partially paid:</strong> Update the amount outstanding and make any next reminder refer to that balance, not the original total.</li>
            <li><strong>Payment pending:</strong> Check whether the payment is still processing before sending another message.</li>
            <li><strong>Disputed or promised:</strong> Pause the normal sequence and review the account before resuming follow-up.</li>
          </ul>
          <p className="mt-4 leading-8 text-gray-700">
            If payment data comes from a connected gateway or accounting system, confirm that the connection is reliable and that updates are being reconciled. If you update payment status manually, make that review part of the workflow.
          </p>
        </section>

        <section id="choose" className="mt-12 scroll-mt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">How to choose invoice reminder software</h2>
          <p className="mt-4 leading-8 text-gray-700">
            Compare tools against the way your business actually bills customers. Useful capabilities to look for include:
          </p>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-gray-700">
            <li>Invoice records with due dates, totals and outstanding balances.</li>
            <li>Configurable reminders before, on and after the due date.</li>
            <li>Support for partial payments and changes to payment status.</li>
            <li>A history showing when reminder emails were sent and to whom.</li>
            <li>Control over reminder wording, timing and time zone.</li>
            <li>Clear pricing and a workflow that fits your existing process.</li>
          </ul>
          <p className="mt-4 leading-8 text-gray-700">
            Ask how the product prevents duplicate reminders, what happens when a payment is received and whether you can pause follow-ups. Test those scenarios before relying on automation for important customer accounts.
          </p>
          <div className="mt-7 rounded-2xl bg-[#21143b] p-7 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">BILLCHASER</p>
            <h3 className="mt-3 text-2xl font-extrabold">Bring invoice follow-ups into one workflow.</h3>
            <p className="mt-3 leading-7 text-white/75">
              BillChaser helps freelancers and small businesses organize invoices, track payment status, schedule email reminders and review reminder activity. Explore the product and check whether its workflow fits your needs.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#21143b] hover:bg-violet-100">Get started</Link>
              <Link href="/pricing" className="rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">View pricing</Link>
            </div>
          </div>
        </section>

        <section className="mt-12 border-t border-black/10 pt-8">
          <h2 className="text-2xl font-extrabold tracking-tight">Invoice reminder automation checklist</h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-gray-700">
            <li>Invoice and customer details are accurate.</li>
            <li>Reminder timing matches the agreed payment terms.</li>
            <li>Emails include the invoice reference and correct balance.</li>
            <li>Paid invoices are excluded from future reminders.</li>
            <li>Partial payments update the outstanding amount.</li>
            <li>Disputes and payment promises can be reviewed before more messages are sent.</li>
            <li>Reminder activity is recorded and easy to audit.</li>
          </ul>
        </section>

        <nav className="mt-12 rounded-2xl border border-violet-100 bg-white p-6">
          <h2 className="font-bold">Continue reading</h2>
          <p className="mt-3 leading-7 text-gray-700">
            Need help writing a follow-up? Read our guide to <Link className="font-semibold text-violet-700 underline" href="/resources/how-to-remind-clients-about-unpaid-invoices">reminding clients about unpaid invoices, with email templates</Link>.
          </p>
        </nav>
      </article>

      <footer className="border-t border-black/5 bg-white px-5 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} BillChaser. <Link href="/" className="font-semibold text-violet-700 hover:underline">Back to home</Link>
      </footer>
    </main>
  );
}
