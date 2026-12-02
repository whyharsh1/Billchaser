
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BillChaser - Automated Invoice Reminders",
  description:
    "Manage invoices, track payments, and automate payment reminder emails with BillChaser.",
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
