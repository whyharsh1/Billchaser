
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BillChaser - Automated Invoice Reminders",
  description:
    "Free invoice management, payment tracking, and automated payment reminders for businesses.",
  icons: {
    icon: "/billchaser-mascot.webp",
    shortcut: "/billchaser-mascot.webp",
    apple: "/billchaser-mascot.webp",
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
        {children}
      </body>
    </html>
  );
}
