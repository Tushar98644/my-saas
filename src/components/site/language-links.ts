import { ENABLED_LOCALES } from "@/i18n/config";
import { PAGE_KEYS } from "@/i18n/pages";
import { publishedByLocale } from "@/i18n/publish";
import type { LanguageLinks } from "./page-languages";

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
