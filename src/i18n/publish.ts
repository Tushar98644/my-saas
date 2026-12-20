import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { ENABLED_LOCALES, isEnabledLocale, type Locale } from "./config";
import { translationsFor, type Namespace } from "./messages";
import {
  localizer,
  PAGE_KEYS,
  pageKey,
  pageNamespaces,
  type Localize,
  type PageKey,
} from "./pages";
import { getLocale, isStrayLanguage } from "./server";
import { blogSlugOf, hasBlogIn, translatedArticles } from "@/lib/seo-pages/blog/translations";
import { keptIn } from "@/lib/seo-pages/kept";

// The pages a set of translated namespaces publishes: those whose namespaces are all in it.
export function pagesTranslatedIn(translated: ReadonlySet<Namespace>): ReadonlySet<PageKey> {
  return new Set(
    PAGE_KEYS.filter((key) => pageNamespaces(key).every((namespace) => translated.has(namespace))),
  );
}

// The public pages a locale serves: every one in English, else those whose namespaces are all translated.
export async function publishedPages(locale: Locale): Promise<ReadonlySet<PageKey>> {
  if (!isEnabledLocale(locale)) return new Set();
  if (locale === "en") return new Set(PAGE_KEYS);
  const translated = await translationsFor(locale);
  const pages = new Set(pagesTranslatedIn(new Set(Object.keys(translated) as Namespace[])));
  // The blog's words alone publish nothing: a language needs translated articles too (docs/blog-translation.md).
  if (!hasBlogIn(locale)) pages.delete("/blog");
  return pages;
}

export async function isPublished(locale: Locale, path: string): Promise<boolean> {
  const key = pageKey(path);
  if (key === null || !(await publishedPages(locale)).has(key)) return false;
  if (!keptIn(locale, path)) return false;
  // An article is published in another language only once it is translated into it.
  const slug = key === "/blog" && locale !== "en" ? blogSlugOf(path) : null;
  return (
    slug === null || (await translatedArticles(locale)).some((article) => article.slug === slug)
  );
}

// The locales a page is published in, English first; none for a path that isn't a public page.
export async function publishedLocales(path: string): Promise<Locale[]> {
  const found = await Promise.all(
    ENABLED_LOCALES.map(async (locale) => ((await isPublished(locale, path)) ? locale : null)),
  );
  return found.filter((locale): locale is Locale => locale !== null);
}

// Each locale's published pages, for the language picker and hint in the browser.
export async function publishedByLocale(): Promise<Partial<Record<Locale, readonly PageKey[]>>> {
  const entries = await Promise.all(
    ENABLED_LOCALES.map(async (locale) => [locale, [...(await publishedPages(locale))]] as const),
  );
  return Object.fromEntries(entries);
}

export async function getLocalize(): Promise<Localize> {
  const locale = await getLocale();
  return localizer(locale, await publishedPages(locale));
}

// A page not published in this request's locale is a 404 there. Call it from the page or a layout: nested
// generateStaticParams must still list every page, since one that returns nothing for a locale prerenders none at all.
// A stray language is a 404 here too: the [lang] layout already answers 404, but a page renders beside its layout,
// so without this the 404 for /favicon.png carried the whole home page's payload (172 KB, 36 KB compressed).
export async function requirePublished(path: string): Promise<void> {
  if ((await isStrayLanguage()) || !(await isPublished(await getLocale(), path))) notFound();
}

// pageMetadata in this request's locale, with the languages the page is published in (or its own alone).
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
