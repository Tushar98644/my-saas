import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";

// Apart from page.tsx: a page that is only read from the cache loads nothing of the renderer.
export async function pageLocale(segment: string, path: string): Promise<Locale | null> {
  const found = localeFromSegment(segment);
  return isEnabledLocale(found) && (await isPublished(found, path)) ? found : null;
}
