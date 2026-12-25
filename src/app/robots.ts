import type { MetadataRoute } from "next";

const siteUrl = "https://www.billchaser.net";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep private application routes crawlable so search engines can
      // read their noindex metadata. API endpoints remain disallowed.
      disallow: ["/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
