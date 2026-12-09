import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import PageViewTracker from "./components/PageViewTracker";

const siteUrl = "https://billchaser.netlify.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BillChaser | Free Invoice Tracking & Payment Reminder Software",
  description:
    "BillChaser is free invoice tracking software for businesses. Create invoices, track paid and overdue balances, and manage scheduled payment reminders.",
  applicationName: "BillChaser",
  verification: {
    google: "pJsyTm5y-ozcuM7vDn4sxJPiZ6jgql0SC9ttnobRVzM",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BillChaser",
    title: "BillChaser | Free Invoice Tracking & Payment Reminders",
    description:
      "Track invoices, monitor outstanding payments, and manage customer payment reminders with BillChaser.",
    images: [
      {
        url: "/billchaser-mascot.webp",
        alt: "BillChaser mascot",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "BillChaser | Free Invoice Tracking & Payment Reminders",
    description:
      "Track invoices, monitor outstanding payments, and manage customer payment reminders with BillChaser.",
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
    "BillChaser provides free invoice tracking and payment reminder tools for businesses.",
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
        {children}
      </body>
    </html>
  );
}
