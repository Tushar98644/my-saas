import { intlLocale, type Locale } from "@/i18n/config";

// Spanish pay is in euros, so it reads as Spain writes it, not as the site's Latin American Spanish.
export function payLocaleTag(locale: Locale): string {
  return locale === "es" ? "es-ES" : intlLocale(locale);
}
