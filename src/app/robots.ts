import type { MetadataRoute } from "next";
import { ROUTES } from "@/components/site/routes";
import { SEARCH_KEYS } from "@/features/board/components/data/types";
import { AI_CRAWLERS, BLOCKED_CRAWLERS, LINK_PREVIEWS } from "@/lib/seo/crawlers";
import { sitemapUrls } from "@/lib/seo/sitemap";

// The same page under endless addresses; ?ref= and ?utm_source= stay open, so links count.
const SEARCHES = [...SEARCH_KEYS, "job", "pro", "next"].map((key) => `/*?*${key}=`);

export default function robots(): MetadataRoute.Robots {
  // /company/<slug>, Studio and sign-in stay open: a crawler must read their noindex tag.
  const open = ["/api/", ROUTES.dashboard, ROUTES.account];
  const disallow = [...open, ...SEARCHES];
  return {
    // A crawler follows only the group that names it, so each open group says all of its own rules.
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow },
      { userAgent: [...LINK_PREVIEWS], allow: "/", disallow: open },
      // No Allow line: a bare "Disallow: /" is the one rule every crawler reads the same way.
      { userAgent: [...BLOCKED_CRAWLERS], disallow: "/" },
    ],
    sitemap: sitemapUrls(),
  };
}
