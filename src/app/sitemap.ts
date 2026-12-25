import type { MetadataRoute } from "next";

const siteUrl = "https://www.billchaser.net";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/pricing`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/resources`, changeFrequency: "weekly", priority: 0.8 },
    {
      url: `${siteUrl}/resources/how-to-remind-clients-about-unpaid-invoices`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/resources/how-to-automate-invoice-reminders`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/resources/manual-vs-automated-invoice-reminders`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    { url: `${siteUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/refunds`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/sponsors`, changeFrequency: "monthly", priority: 0.2 },
  ];
}
