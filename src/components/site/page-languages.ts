import {
  DEFAULT_LOCALE,
  ENABLED_LOCALES,
  LANGUAGE_NAMES,
  localeSegment,
  type Locale,
} from "@/i18n/config";
import { PAGE_KEYS, SECTION_KEYS, type PageKey } from "@/i18n/pages";

// The rest are tables the browser has too, so each cached page carries only a few paths.
export type LanguageLinks = {
  unpublished: Partial<Record<Locale, readonly PageKey[]>>;
};

export type LanguageTable = {
  languages: readonly { locale: Locale; segment: string; prefix: string; name: string }[];
  pages: Partial<Record<Locale, readonly string[]>>;
  sections: readonly string[];
};

function languageTable({ unpublished }: LanguageLinks): LanguageTable {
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
