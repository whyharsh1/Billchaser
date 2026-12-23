import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import PageViewTracker from "./components/PageViewTracker";
import SubscriptionGate from "./components/SubscriptionGate";
import WorkspaceChrome from "./components/WorkspaceChrome";

const siteUrl = "https://www.billchaser.net";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "BillChaser | Invoice Tracking & Automated Payment Reminders",
  description:
    "Track invoices, reconcile payments and automate polite customer reminders with BillChaser. Plans are $9/month or $89/year.",
  applicationName: "BillChaser",
  authors: [{ name: "Harsh Chaurasia", url: "https://x.com/whyharshh" }],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "pJsyTm5y-ozcuM7vDn4sxJPiZ6jgql0SC9ttnobRVzM",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BillChaser",
    title: "BillChaser | Invoice Tracking & Automated Payment Reminders",
    description:
      "Track invoices, reconcile payments and automate polite customer reminders. Plans: $9/month or $89/year.",
    images: [
      {
        url: "/billchaser-mascot.webp",
        alt: "BillChaser mascot",
      },
    ],
  },
  twitter: {
    card: "summary",
    creator: "@whyharshh",
    title: "BillChaser | Invoice Tracking & Automated Payment Reminders",
    description:
      "Track invoices, reconcile payments and automate polite customer reminders. Plans from $9/month.",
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
  email: "harshchaurasia076@gmail.com",
  description:
    "BillChaser helps businesses track invoices, reconcile payments and automate polite payment reminders. Plans are $9/month or $89/year.",
  founder: {
    "@type": "Person",
    name: "Harsh Chaurasia",
    email: "harshchaurasia076@gmail.com",
    url: "https://x.com/whyharshh",
    sameAs: ["https://x.com/whyharshh"],
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "Founder contact",
    email: "harshchaurasia076@gmail.com",
  },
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
