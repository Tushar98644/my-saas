import type { MetadataRoute } from "next";
import { LEGAL_LAST_UPDATED, PRIVACY_LAST_UPDATED, ROUTES } from "@/components/site/routes";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { isPublished, publishedLocales } from "@/i18n/publish";
import { translatedBlogDays } from "@/content/blog";
import { ownLanguagePayPages, seoPages } from "@/content/pages";
import { BOARD_PATHS, PRODUCT_PAGES_UPDATED, SEO_PATHS } from "@/content/paths";
import { absoluteUrl } from "@/lib/seo/urls";

type Page = { path: string; lastModified: string };

function englishPages(): Page[] {
  const pages = [
    ROUTES.home,
    ROUTES.pricing,
    BOARD_PATHS.map,
    BOARD_PATHS.salaries,
    BOARD_PATHS.extension,
    SEO_PATHS.jobMatch,
  ].map((path) => ({
    path,
    lastModified: PRODUCT_PAGES_UPDATED,
  }));
  const guides = seoPages().map(({ path, lastModified }) => ({ path, lastModified }));
  const legal = [ROUTES.privacy, ROUTES.terms, ROUTES.refunds, ROUTES.acceptableUse].map(
    (path) => ({
      path,
      lastModified: path === ROUTES.privacy ? PRIVACY_LAST_UPDATED : LEGAL_LAST_UPDATED,
    }),
  );
  return [...pages, ...guides, ...legal];
}

function alternates(path: string, locales: readonly Locale[]) {
  if (locales.length < 2) return {};
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = absoluteUrl(localizedPath(locale, path));
  languages["x-default"] = absoluteUrl(path);
  return { alternates: { languages } };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await Promise.all(
    englishPages().map(async (page) => ({
      ...page,
      locales: await publishedLocales(page.path),
    })),
  );
  const blogDays = await translatedBlogDays();
  const entry = (page: (typeof pages)[number], locale: Locale) => ({
    url: absoluteUrl(localizedPath(locale, page.path)),
    lastModified: blogDays[locale]?.get(page.path) ?? page.lastModified,
    ...alternates(page.path, page.locales),
  });
  const english = pages.map((page) => entry(page, DEFAULT_LOCALE));
  const translated = pages.flatMap((page) =>
    page.locales.filter((locale) => locale !== DEFAULT_LOCALE).map((locale) => entry(page, locale)),
  );
  const own = ownLanguagePayPages();
  const served = await Promise.all(own.map(({ locale, path }) => isPublished(locale, path)));
  const ownLanguage = own
    .filter((_, index) => served[index])
    .map(({ locale, path, lastModified }) => ({
      url: absoluteUrl(localizedPath(locale, path)),
      lastModified,
    }));
  return [...english, ...translated, ...ownLanguage];
}
