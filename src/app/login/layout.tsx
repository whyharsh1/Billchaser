import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in to BillChaser | Secure Invoice Workspace",
  description:
    "Sign in to BillChaser to manage your invoices, review payment status and organise customer follow-ups.",
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
