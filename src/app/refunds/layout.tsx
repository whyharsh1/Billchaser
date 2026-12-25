import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/refunds" },
};

export default function RefundsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
