import type { MetadataRoute } from "next";
import { ROUTES } from "@/components/site/routes";
import { AI_CRAWLERS, BLOCKED_CRAWLERS } from "@/lib/seo/crawlers";
import { sitemapUrls } from "@/lib/seo/sitemap";

export default function robots(): MetadataRoute.Robots {
  // Studio, sign-in and reminders stay crawlable so search engines can read their noindex tag.
  const disallow = ["/api/", ROUTES.dashboard, ROUTES.account];
  return {
    // A crawler follows only the group that names it, so each open group repeats the same rules.
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow },
      // No Allow line: a bare "Disallow: /" is the one rule every crawler reads the same way.
      { userAgent: [...BLOCKED_CRAWLERS], disallow: "/" },
    ],
    sitemap: sitemapUrls(),
  };
}
