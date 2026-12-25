import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manual vs Automated Invoice Reminders: Pros, Cons & Best Fit | BillChaser",
  description:
    "Compare manual and automated invoice reminders for a small business. Learn the trade-offs, when to automate and how to build a reliable hybrid follow-up workflow.",
  alternates: {
    canonical: "/resources/manual-vs-automated-invoice-reminders",
  },
  openGraph: {
    type: "article",
    title: "Manual vs Automated Invoice Reminders | BillChaser",
    description:
      "A practical comparison of manual and automated invoice follow-ups for small businesses.",
  },
};

export default function ManualVsAutomatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
