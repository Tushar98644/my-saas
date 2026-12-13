import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, ENABLED_LOCALES, LANGUAGE_NAMES, localeSegment } from "@/i18n/config";
import {
  localizedPath,
  PAGE_KEYS,
  pageKey,
  SECTION_KEYS,
  unprefixedPath,
  type PageKey,
} from "@/i18n/pages";
import { publishedByLocale } from "@/i18n/publish";
import { hintTarget, LanguageHint } from "./language-hint";
import { LanguageHintLoader } from "./language-hint-loader";
import { languageLinks } from "./language-links";
import { languageTable, pageLanguages, type LanguageLinks } from "./page-languages";

// Every page but these: what a language that publishes only them sends.
const only = (...keys: PageKey[]) => PAGE_KEYS.filter((key) => !keys.includes(key));

// Spanish publishes the home page and pricing, German pricing, the others nothing.
const LINKS: LanguageLinks = {
  unpublished: { es: only("/", "/pricing"), "pt-BR": only(), fr: only(), de: only("/pricing") },
};

describe("the language hint", () => {
  it("offers the page in the browser's first language it's published in, never over English", () => {
    const pricing = pageLanguages("/pricing", LINKS);
    expect(hintTarget(["es-MX", "en"], pricing)).toMatchObject({
      locale: "es",
      href: "/es/pricing",
    });
    expect(hintTarget(["ja", "de-AT"], pricing)).toMatchObject({
      locale: "de",
      href: "/de/pricing",
    });
    expect(hintTarget(["en-GB", "es"], pricing)).toBeNull();
    expect(hintTarget(["fr-FR"], pricing)).toBeNull();
    expect(hintTarget(["es"], pageLanguages("/compare", LINKS))).toBeNull();
  });

  it("reads the same path whether the server sees /en/… or the browser sees /…", () => {
    expect(pageLanguages("/en/pricing", LINKS)).toEqual(pageLanguages("/pricing", LINKS));
    expect(pageLanguages("/", LINKS).map(({ href }) => href)).toEqual(["/", "/es"]);
    expect(pageLanguages("/studio", LINKS)).toEqual([]);
  });

  it("rebuilds in the browser the same map the server sent whole before, for every language", async () => {
    const links = await languageLinks();
    expect(languageTable(links)).toEqual({
      languages: ENABLED_LOCALES.map((locale) => ({
        locale,
        segment: localeSegment(locale),
        prefix: locale === DEFAULT_LOCALE ? "" : `/${localeSegment(locale)}`,
        name: LANGUAGE_NAMES[locale],
      })),
      pages: await publishedByLocale(),
      sections: SECTION_KEYS,
    });
    // Only the pages a language leaves out cross to the browser; English publishes them all.
    expect(links.unpublished[DEFAULT_LOCALE]).toBeUndefined();
    expect(JSON.stringify(links).length).toBeLessThan(500);
  });

  it("finds the languages src/i18n/pages.ts would, for every public page", async () => {
    const links = await languageLinks();
    const published = await publishedByLocale();
    const paths = PAGE_KEYS.flatMap((key) => [key, `${key}/x`, `/en${key}`, `/es${key}`]);
    for (const pathname of [...paths, "", "/studio", "/pt-br/pricing", "/de"]) {
      const path = unprefixedPath(pathname);
      const key = pageKey(path);
      const expected = (key ? ENABLED_LOCALES : [])
        .filter((locale) => key && published[locale]?.includes(key))
        .map((locale) => ({
          locale,
          name: LANGUAGE_NAMES[locale],
          href: localizedPath(locale, path),
        }));
      expect(pageLanguages(pathname, links), pathname).toEqual(expected);
    }
  });

  it("draws nothing on the server, so the page never shifts when it appears", () => {
    const hints = { es: { text: "También en español.", link: "Leer", dismiss: "Cerrar" } };
    expect(renderToStaticMarkup(<LanguageHint hints={hints} links={LINKS} />)).toBe("");
    expect(renderToStaticMarkup(<LanguageHintLoader hints={hints} links={LINKS} />)).toBe("");
  });
});
