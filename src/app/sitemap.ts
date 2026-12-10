import type { MetadataRoute } from "next";

const siteUrl = "https://www.billchaser.net";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date("2026-12-10T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/pricing`,
      lastModified: new Date("2026-12-10T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/sponsors`,
      lastModified: new Date("2026-12-10T00:00:00.000Z"),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
