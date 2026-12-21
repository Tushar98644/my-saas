import { intlLocale, type Locale } from "@/i18n/config";

// The Intl locale the pay pages and their calculator write amounts in. Spanish pay is in euros, so it reads as
// Spain writes it (20.000 €, 1.500,50 €), not as the site's Latin American Spanish (EUR 20,000.00).
export function payLocaleTag(locale: Locale): string {
  return locale === "es" ? "es-ES" : intlLocale(locale);
}
