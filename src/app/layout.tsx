import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import PageViewTracker from "./components/PageViewTracker";
import SubscriptionGate from "./components/SubscriptionGate";

const siteUrl = "https://www.billchaser.net";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BillChaser | Automated Invoice Reminders & Payment Tracking",
  description:
    "BillChaser helps freelancers and service businesses manage invoices, track payments and send scheduled email reminders. Start with a 7-day free trial.",
  applicationName: "BillChaser",
  verification: {
    google: "pJsyTm5y-ozcuM7vDn4sxJPiZ6jgql0SC9ttnobRVzM",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BillChaser",
    title: "BillChaser | AI Accounts Receivable Assistant",
    description:
      "Manage invoices, track full and partial payments, and automate customer email reminders with BillChaser.",
    images: [
      {
        url: "/billchaser-mascot.webp",
        alt: "BillChaser mascot",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "BillChaser | AI Accounts Receivable Assistant",
    description:
      "Organise invoices, track payments and schedule customer email reminders with BillChaser.",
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
    "BillChaser helps freelancers and service businesses organise invoices, track payments and send scheduled email reminders.",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={{
        "--font-geist-sans": "'Geist', Arial, Helvetica, sans-serif",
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
        <SubscriptionGate>{children}</SubscriptionGate>
      </body>
    </html>
  );
}
