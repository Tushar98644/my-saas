import {
  DEFAULT_LOCALE,
  ENABLED_LOCALES,
  LANGUAGE_NAMES,
  localeSegment,
  type Locale,
} from "@/i18n/config";
import { PAGE_KEYS, SECTION_KEYS, type PageKey } from "@/i18n/pages";

// What the server sends the browser to list a page's languages (./language-links): only the public pages each language
// doesn't publish. The rest are static tables the browser has too, so a page's RSC payload, stored with every cached
// page, carries a few paths instead of every page in every language (about 3 KB).
export type LanguageLinks = {
  unpublished: Partial<Record<Locale, readonly PageKey[]>>;
};

// The full map pageLanguages reads, rebuilt in the browser exactly as the server used to send it.
export type LanguageTable = {
  // Each served language, English first: its URL segment (/en/… is how the server renders English), path prefix and own name.
  languages: readonly { locale: Locale; segment: string; prefix: string; name: string }[];
  // The public pages each language publishes (English all of them); a section's key also covers the pages under it.
  pages: Partial<Record<Locale, readonly string[]>>;
  sections: readonly string[];
};

export function languageTable({ unpublished }: LanguageLinks): LanguageTable {
  return {
    languages: ENABLED_LOCALES.map((locale) => ({
      locale,
      segment: localeSegment(locale),
      prefix: locale === DEFAULT_LOCALE ? "" : `/${localeSegment(locale)}`,
      name: LANGUAGE_NAMES[locale],
    })),
    pages: Object.fromEntries(
      ENABLED_LOCALES.map((locale) => [
        locale,
        PAGE_KEYS.filter((key) => !unpublished[locale]?.includes(key)),
      ]),
    ),
    sections: SECTION_KEYS,
  };
}

const pathOnly = (href: string) => /^[^?#]*/.exec(href)?.[0] || "/";

// The languages this path is published in, as src/i18n/pages.ts reads it; the server sees /en/… and the browser /…, so both match.
export function pageLanguages(pathname: string, links: LanguageLinks) {
  const { languages, pages, sections } = languageTable(links);
  const [, first = "", ...rest] = pathname.split("/");
  const path = languages.some(({ segment }) => segment === first) ? `/${rest.join("/")}` : pathname;
  const page = pathOnly(path);
  const key = (pages[languages[0]?.locale ?? "en"] ?? []).find(
    (key) => page === key || (sections.includes(key) && page.startsWith(`${key}/`)),
  );
  if (!key) return [];
  const tail = path.slice(/^[^?#]*/.exec(path)?.[0].length ?? 0);
  return languages
    .filter(({ locale }) => pages[locale]?.includes(key))
    .map(({ locale, prefix, name }) => ({
      locale,
      name,
      href: prefix ? `${prefix}${page === "/" ? "" : page}${tail}` : path,
    }));
}
