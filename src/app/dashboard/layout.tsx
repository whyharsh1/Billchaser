import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "BillChaser Dashboard | Invoice and Payment Workspace",
  description:
    "Access your private BillChaser workspace to review invoices, payment status, outstanding balances and reminder activity.",
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
