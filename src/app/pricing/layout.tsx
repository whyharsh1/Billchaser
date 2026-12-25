import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BillChaser Pricing | Invoice Reminder Software Plans",
  description:
    "Compare BillChaser plans for invoice tracking, payment reconciliation and automated customer reminders. Choose $9/month or $89/year.",
  alternates: {
    canonical: "/pricing",
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
