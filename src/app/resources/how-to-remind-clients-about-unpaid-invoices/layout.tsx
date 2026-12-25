import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overdue Invoice Follow-Up: Timeline and Email Templates | BillChaser",
  description:
    "Learn when to follow up on an overdue invoice, what to say at each stage and use practical email templates to request payment professionally.",
  alternates: {
    canonical: "/resources/how-to-remind-clients-about-unpaid-invoices",
  },
  openGraph: {
    type: "article",
    title: "Overdue Invoice Follow-Up: A Practical Timeline and Email Templates",
    description:
      "A practical overdue invoice follow-up timeline, with professional email examples and advice for handling late, partial or disputed payments.",
  },
};

export default function UnpaidInvoiceGuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
