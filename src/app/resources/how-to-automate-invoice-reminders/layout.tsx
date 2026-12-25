import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How to Automate Invoice Reminders for a Small Business | BillChaser",
  description:
    "Learn how to automate invoice reminders, set a sensible follow-up schedule, check payment status and choose invoice reminder software for a small business.",
  alternates: {
    canonical: "/resources/how-to-automate-invoice-reminders",
  },
  openGraph: {
    type: "article",
    title: "How to Automate Invoice Reminders for a Small Business",
    description:
      "A practical guide to reminder schedules, payment-status checks and reliable invoice follow-up automation.",
  },
};

export default function AutomateInvoiceRemindersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
