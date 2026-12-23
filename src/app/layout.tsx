import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import PageViewTracker from "./components/PageViewTracker";
import SubscriptionGate from "./components/SubscriptionGate";
import WorkspaceChrome from "./components/WorkspaceChrome";

const siteUrl = "https://www.billchaser.net";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BillChaser | Invoice Tracking & Payment Reminders from $9/month",
  description:
    "Manage invoices, track overdue balances and schedule payment reminders with BillChaser. Plans start at $9 per month or $89 per year.",
  applicationName: "BillChaser",
  verification: {
    google: "pJsyTm5y-ozcuM7vDn4sxJPiZ6jgql0SC9ttnobRVzM",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BillChaser",
    title: "BillChaser | Invoice Tracking & Payment Reminders",
    description:
      "Manage invoices, track payments and schedule customer reminders. Choose $9/month or $89/year.",
    images: [
      {
        url: "/billchaser-mascot.webp",
        alt: "BillChaser mascot",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "BillChaser | Invoice Tracking & Payment Reminders",
    description:
      "Manage invoices, track payments and schedule customer reminders. Plans from $9/month.",
    images: ["/billchaser-mascot.webp"],
  },
  icons: {
    icon: "/billchaser-mascot.webp",
    shortcut: "/billchaser-mascot.webp",
    apple: "/billchaser-mascot.webp",
  },
};

const organizationStructuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "BillChaser",
  url: siteUrl,
  logo: `${siteUrl}/billchaser-mascot.webp`,
  description:
    "BillChaser provides invoice tracking and payment reminder tools for businesses, with plans from $9 per month.",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={{
        "--font-geist-sans": "Arial, Helvetica, sans-serif",
        "--font-geist-mono": "Consolas, monospace",
      } as React.CSSProperties}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationStructuredData).replace(/</g, "\\u003c"),
          }}
        />
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        <SubscriptionGate><WorkspaceChrome>{children}</WorkspaceChrome></SubscriptionGate>
      </body>
    </html>
  );
}
