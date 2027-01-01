import Link from "next/link";

const siteUrl = "https://www.billchaser.net";
const resources = [
  {
    category: "INVOICE FOLLOW-UP",
    title: "Overdue Invoice Follow-Up: Timing and Email Templates",
    description:
      "Use a practical overdue invoice follow-up timeline, learn what to include in each message and adapt four professional payment reminder email templates.",
    href: "/resources/how-to-remind-clients-about-unpaid-invoices",
    readTime: "Practical email examples",
  },
  {
    category: "WORKFLOW AUTOMATION",
    title: "How to Automate Invoice Reminders for a Small Business",
    description:
      "Build a repeatable reminder workflow, choose sensible timing, check payment status and handle paid or partially paid invoices.",
    href: "/resources/how-to-automate-invoice-reminders",
    readTime: "Automation workflow guide",
  },
  {
    category: "SMALL BUSINESS COMPARISON",
    title: "Manual vs Automated Invoice Reminders: Which Is Better?",
    description:
      "Compare the trade-offs, decide when automation makes sense and build a hybrid follow-up process that keeps people in control of exceptions.",
    href: "/resources/manual-vs-automated-invoice-reminders",
    readTime: "Practical comparison",
  },
];

const collectionStructuredData = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "BillChaser Resources: Invoice Follow-Up and Payment Reminder Guides",
  description:
    "Practical guides for freelancers and small businesses on invoice follow-ups, payment reminder emails and invoice reminder automation.",
  url: `${siteUrl}/resources`,
  isPartOf: { "@type": "WebSite", name: "BillChaser", url: siteUrl },
  mainEntity: {
    "@type": "ItemList",
    itemListElement: resources.map((resource, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: resource.title,
      url: `${siteUrl}${resource.href}`,
    })),
  },
};

export default function ResourcesPage() {
  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#24212b]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            BillChaser<span className="text-violet-600">.</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/pricing" className="hover:text-violet-700">Pricing</Link>
            <Link href="/signup" className="rounded-full bg-violet-700 px-4 py-2 text-white hover:bg-violet-800">Get started</Link>
          </nav>
        </div>
      </header>

      <article className="mx-auto max-w-5xl px-5 py-14 sm:py-20">
        <div className="mb-8 text-sm font-semibold text-violet-700">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="px-2 text-gray-400">/</span>
          <span>Resources</span>
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-700">BILLCHASER LEARNING CENTER</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          Practical guides to getting invoices paid
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-600">
          Clear, practical advice for freelancers and small businesses that want to spend less time chasing payments. Explore guides to writing professional invoice follow-ups, planning reminder schedules and automating repeatable accounts-receivable tasks.
        </p>

        <section aria-labelledby="guides-heading" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">GUIDES</p>
              <h2 id="guides-heading" className="mt-2 text-2xl font-extrabold tracking-tight">Invoice follow-up and automation</h2>
            </div>
            <span className="text-sm text-gray-500">{resources.length} practical guides</span>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {resources.map((resource) => (
              <article key={resource.href} className="flex h-full flex-col rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
                <p className="text-xs font-bold tracking-[0.16em] text-violet-700">{resource.category}</p>
                <h3 className="mt-3 text-xl font-extrabold leading-snug">
                  <Link href={resource.href} className="hover:text-violet-700">{resource.title}</Link>
                </h3>
                <p className="mt-3 flex-1 leading-7 text-gray-600">{resource.description}</p>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-black/5 pt-4">
                  <span className="text-xs text-gray-500">{resource.readTime}</span>
                  <Link href={resource.href} className="text-sm font-bold text-violet-700 hover:underline">Read guide →</Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-violet-100 bg-white p-7">
          <h2 className="text-2xl font-extrabold tracking-tight">Build a more consistent invoice follow-up process</h2>
          <p className="mt-4 max-w-3xl leading-8 text-gray-700">
            A reliable process starts with accurate invoice details, clear payment terms and a record of what has already been sent. Before each reminder, check the current balance. Stop follow-ups when an invoice is paid, update the amount after a partial payment and review disputes or promised payment dates instead of sending an automatic repeat message.
          </p>
          <p className="mt-4 max-w-3xl leading-8 text-gray-700">
            BillChaser helps freelancers and small businesses organize invoices, track payment status, schedule email reminders and review reminder activity. Explore the product to see whether its workflow fits the way you manage receivables.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/pricing" className="rounded-full border border-violet-200 px-5 py-3 text-sm font-bold text-violet-800 hover:bg-violet-50">View pricing</Link>
            <Link href="/signup" className="rounded-full bg-violet-700 px-5 py-3 text-sm font-bold text-white hover:bg-violet-800">Explore BillChaser</Link>
          </div>
        </section>
      </article>

      <footer className="border-t border-black/5 bg-white px-5 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} BillChaser. <Link href="/" className="font-semibold text-violet-700 hover:underline">Back to home</Link>
      </footer>
    </main>
  );
}
