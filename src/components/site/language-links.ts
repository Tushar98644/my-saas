import { ENABLED_LOCALES } from "@/i18n/config";
import { PAGE_KEYS } from "@/i18n/pages";
import { publishedByLocale } from "@/i18n/publish";
import type { LanguageLinks } from "./page-languages";

// For the language picker and hint in the browser: the pages each language leaves out (English none), which only the
// server can tell from its translations. The browser rebuilds the rest from tables it has too (languageTable).
export async function languageLinks(): Promise<LanguageLinks> {
  const published = await publishedByLocale();
  return {
    unpublished: Object.fromEntries(
      ENABLED_LOCALES.flatMap((locale) => {
        const missing = PAGE_KEYS.filter((key) => !published[locale]?.includes(key));
        return missing.length > 0 ? [[locale, missing]] : [];
      }),
    ),
  };
}
