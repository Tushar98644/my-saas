import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { ENABLED_LOCALES, isEnabledLocale, type Locale } from "./config";
import { translationsFor, type Namespace } from "./messages";
import { PAGE_KEYS, pageKey, pageNamespaces, type Localize, type PageKey } from "./pages";
import { getLocale, isStrayLanguage } from "./server";
import { blogSlugOf, hasBlogIn, translatedArticles } from "@/content/blog/translations";
import { keptIn, keptLinks } from "@/content/kept";

export function pagesTranslatedIn(translated: ReadonlySet<Namespace>): ReadonlySet<PageKey> {
  return new Set(
    PAGE_KEYS.filter((key) => pageNamespaces(key).every((namespace) => translated.has(namespace))),
  );
}

export async function publishedPages(locale: Locale): Promise<ReadonlySet<PageKey>> {
  if (!isEnabledLocale(locale)) return new Set();
  if (locale === "en") return new Set(PAGE_KEYS);
  const translated = await translationsFor(locale);
  const pages = new Set(pagesTranslatedIn(new Set(Object.keys(translated) as Namespace[])));
  if (!hasBlogIn(locale)) pages.delete("/blog");
  return pages;
}

export async function isPublished(locale: Locale, path: string): Promise<boolean> {
  const key = pageKey(path);
  if (key === null || !(await publishedPages(locale)).has(key)) return false;
  if (!keptIn(locale, path)) return false;
  const slug = key === "/blog" && locale !== "en" ? blogSlugOf(path) : null;
  return (
    slug === null || (await translatedArticles(locale)).some((article) => article.slug === slug)
  );
}

export async function publishedLocales(path: string): Promise<Locale[]> {
  const found = await Promise.all(
    ENABLED_LOCALES.map(async (locale) => ((await isPublished(locale, path)) ? locale : null)),
  );
  return found.filter((locale): locale is Locale => locale !== null);
}

export async function publishedByLocale(): Promise<Partial<Record<Locale, readonly PageKey[]>>> {
  const entries = await Promise.all(
    ENABLED_LOCALES.map(async (locale) => [locale, [...(await publishedPages(locale))]] as const),
  );
  return Object.fromEntries(entries);
}

export async function getLocalize(): Promise<Localize> {
  const locale = await getLocale();
  return keptLinks(locale, await publishedPages(locale));
}

// Not by trimming generateStaticParams: one that returns nothing for a locale prerenders none.
export async function requirePublished(path: string): Promise<void> {
  if ((await isStrayLanguage()) || !(await isPublished(await getLocale(), path))) notFound();
}

export async function localizedMetadata({
  ownLanguageOnly = false,
  ...options
}: Omit<PageMetadataOptions, "locale" | "locales"> & {
  ownLanguageOnly?: boolean;
}): Promise<Metadata> {
  const locale = await getLocale();
  return pageMetadata({
    ...options,
    locale,
    locales: ownLanguageOnly ? [locale] : await publishedLocales(options.path),
  });
}
