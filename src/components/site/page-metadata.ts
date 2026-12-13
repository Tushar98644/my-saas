import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, openGraphLocale, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";

export type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  noindex?: boolean;
  // The page's language and every language it is published in (src/i18n/publish.ts); English alone when left out.
  locale?: Locale;
  locales?: readonly Locale[];
  // An article's dates, byline and topic, which make its og:type "article".
  article?: { publishedTime: string; modifiedTime: string; authors: string[]; section?: string };
  // Feeds the page points readers to, by MIME type, such as the blog's RSS.
  feeds?: Record<string, string>;
};

// The root layout's title template appends this to every page title that isn't absolute.
export const TITLE_SUFFIX = ` · ${BRAND.name}`;

export function fullTitle({
  title,
  absoluteTitle = false,
}: Pick<PageMetadataOptions, "title" | "absoluteTitle">): string {
  return absoluteTitle ? title : `${title}${TITLE_SUFFIX}`;
}

// A root-level image route (src/app/opengraph-image.tsx) gets no hash suffix in its path. Its size and alt
// text are left out (docs/page-weight/REPORT.md): the 1200x630 PNG says its own size, and no share card reads alt.
const OG_IMAGE = { url: "/opengraph-image", type: "image/png" };

// Each published language's address, and English for everyone else (x-default); nothing for a page in one language.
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
  locale = DEFAULT_LOCALE,
  locales = [locale],
  article,
  feeds,
}: PageMetadataOptions): Metadata {
  const shareTitle = fullTitle({ title, absoluteTitle });
  const url = localizedPath(locale, path);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      ...languageAlternates(path, locales),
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
    // X reads og:title, og:description and og:image when its own tags are missing. Next copies the title and
    // description over anyway; an empty images list (not left out, which Next fills from openGraph) keeps the
    // twitter:image and twitter:image:alt tags off the page.
    twitter: { card: "summary_large_image", images: [] },
  };
}
