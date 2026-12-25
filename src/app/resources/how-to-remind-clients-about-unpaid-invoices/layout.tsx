import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How to Remind Clients About Unpaid Invoices (Email Templates) | BillChaser",
  description:
    "Learn when to follow up on an unpaid invoice, what to include in a polite payment reminder, and use practical email templates for due and overdue invoices.",
  alternates: {
    canonical: "/resources/how-to-remind-clients-about-unpaid-invoices",
  },
  openGraph: {
    type: "article",
    title: "How to Remind Clients About Unpaid Invoices",
    description:
      "A practical guide to polite invoice follow-ups, timing and ready-to-use payment reminder email templates.",
  },
};

export default function UnpaidInvoiceGuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
