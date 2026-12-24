import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, openGraphLocale, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { SEO_LIMITS } from "@/lib/seo/limits";

export type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  noindex?: boolean;
  // The page search engines should list instead of this one; hreflang is then that page's to say.
  canonical?: string;
  locale?: Locale;
  locales?: readonly Locale[];
  article?: { publishedTime: string; modifiedTime: string; authors: string[]; section?: string };
  feeds?: Record<string, string>;
};

export const TITLE_SUFFIX = ` · ${BRAND.name}`;

export function fullTitle({
  title,
  absoluteTitle = false,
}: Pick<PageMetadataOptions, "title" | "absoluteTitle">): string {
  const branded = `${title}${TITLE_SUFFIX}`;
  return absoluteTitle || branded.length > SEO_LIMITS.title ? title : branded;
}

// A root-level image route gets no hash suffix in its path.
const OG_IMAGE = { url: "/opengraph-image", type: "image/png" };

function languageAlternates(path: string, locales: readonly Locale[]) {
  if (locales.length < 2) return {};
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = localizedPath(locale, path);
  languages["x-default"] = path;
  return { languages };
}

// Next merges metadata one level deep, so openGraph here replaces the root's, image included.
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  noindex = false,
  canonical,
  locale = DEFAULT_LOCALE,
  locales = [locale],
  article,
  feeds,
}: PageMetadataOptions): Metadata {
  const shareTitle = fullTitle({ title, absoluteTitle });
  const url = localizedPath(locale, path);
  return {
    title: shareTitle === title ? { absolute: title } : title,
    description,
    alternates: {
      canonical: canonical ?? url,
      ...(canonical ? {} : languageAlternates(path, locales)),
      ...(feeds ? { types: feeds } : {}),
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      ...(article ? { type: "article", ...article } : { type: "website" }),
      siteName: BRAND.name,
      locale: openGraphLocale(locale),
      url,
      title: shareTitle,
      description,
      images: [{ ...OG_IMAGE }],
    },
    // X falls back to the og: tags; without this empty list Next would copy images from openGraph.
    twitter: { card: "summary_large_image", images: [] },
  };
}
