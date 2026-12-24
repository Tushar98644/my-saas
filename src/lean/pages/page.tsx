/** @jsxImportSource @/lean */
import { pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { publishedLocales } from "@/i18n/publish";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import type { Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import type { LeanPageResult } from "./company";
import { renderNotFound } from "./not-found";

// The route template analytics reads: every language but English sits under /[lang].
export function routeIn(locale: Locale, route: string): string {
  return locale === "en" ? route : `/[lang]${route}`;
}

// locales: the languages the page is in, when they aren't the ones its path is published in.
export async function renderPage({
  locale,
  locales: given,
  meta,
  route,
  assets,
  jsonLd = [],
  scripts = [],
  main,
}: {
  locale: Locale;
  locales?: readonly Locale[];
  meta: Omit<PageMetadataOptions, "locale" | "locales">;
  route: string;
  assets: LeanAssets;
  jsonLd?: readonly object[];
  scripts?: readonly string[];
  main: Html;
}): Promise<string> {
  const [locales, words] = await Promise.all([
    given ?? publishedLocales(meta.path),
    shellWords(locale),
  ]);
  const metadata = await withRootMetadata(locale, pageMetadata({ ...meta, locale, locales }));
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts, jsonLd }),
    route: routeIn(locale, route),
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, meta.path) })),
    children: main,
  });
}

export { pageLocale } from "./page-locale";

export async function notFoundPage(
  segment: string,
  route: string,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  return {
    status: 404,
    html: await renderNotFound(locale, routeIn(locale, route), assets),
    noindex: true,
  };
}
