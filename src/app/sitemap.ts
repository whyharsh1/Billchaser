import type { MetadataRoute } from "next";

const siteUrl = "https://www.billchaser.net";

export default function sitemap(): MetadataRoute.Sitemap {
  const updatedAt = new Date();

  return [
    {
      url: siteUrl,
      lastModified: updatedAt,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/pricing`,
      lastModified: updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: updatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: updatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/refunds`,
      lastModified: updatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/sponsors`,
      lastModified: updatedAt,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
