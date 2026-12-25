import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Invoice Follow-Up Resources & Automation Guides | BillChaser",
  description:
    "Explore practical invoice follow-up guides, payment reminder email templates and invoice reminder automation advice for freelancers and small businesses.",
  alternates: {
    canonical: "/resources",
  },
  openGraph: {
    type: "website",
    title: "Invoice Follow-Up Resources & Automation Guides | BillChaser",
    description:
      "Practical guides to unpaid invoice follow-ups, payment reminder emails and invoice reminder automation.",
  },
};

export default function ResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
