import { DEFAULT_LOCALE, ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import type { HintCopy } from "./language-hint";

export async function languageHints(): Promise<Partial<Record<Locale, HintCopy>>> {
  const others = ENABLED_LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);
  const hints = await Promise.all(
    others.map(async (locale) => [locale, (await loadMessages(locale, "site")).languageHint]),
  );
  return Object.fromEntries(hints);
}
