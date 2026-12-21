import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import type { Localize } from "@/i18n/pages";
import { type JsonLdLocale } from "@/lib/seo/json-ld";

// The page's language, the site's description in it and its addresses; English is ENGLISH_JSON_LD.
export function homeJsonLdLocale(
  locale: Locale,
  description: string,
  href: Localize,
): JsonLdLocale {
  return { language: locale, description, home: href(ROUTES.home), pricing: href(ROUTES.pricing) };
}
