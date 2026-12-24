import type { MetadataRoute } from "next";
import { ROUTES } from "@/components/site/routes";
import { SEARCH_KEYS } from "@/features/board/components/data/types";
import { DEFAULT_LOCALE, ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import {
  AI_CRAWLERS,
  BIG_PAGE_KINDS,
  BLOCKED_CRAWLERS,
  KEPT_SMALL_CRAWLERS,
  LINK_PREVIEWS,
} from "@/lib/seo/crawlers";
import { sitemapUrls } from "@/lib/seo/sitemap";

// The same page under endless addresses; ?ref= and ?utm_source= stay open, so links count.
const SEARCHES = [...SEARCH_KEYS, "job", "pro", "next"].map((key) => `/*?*${key}=`);

// Each kind once per language, spelled out: not every crawler reads a "*" inside a path.
const BIG_PAGES = ENABLED_LOCALES.flatMap((locale) =>
  BIG_PAGE_KINDS.map(
    (kind) => `${locale === DEFAULT_LOCALE ? "" : `/${localeSegment(locale)}`}/${kind}/`,
  ),
);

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
      { userAgent: [...KEPT_SMALL_CRAWLERS], allow: "/", disallow: [...disallow, ...BIG_PAGES] },
    ],
    sitemap: sitemapUrls(),
  };
}
