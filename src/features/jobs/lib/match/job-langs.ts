import type { Locale } from "@/i18n/config";
import { CONTENT_LANGS, contentLangOf, type ContentLang } from "@/i18n/languages";

// Hidden until every screen is translated (docs/i18n.md).
export const JOB_LANGUAGES_LIVE = false;

export function defaultJobLangs(ui: Locale): ContentLang[] {
  return [...new Set<ContentLang>([contentLangOf(ui) ?? "en", "en"])];
}

export function jobLangsFor(
  saved: readonly ContentLang[] | null | undefined,
  ui: Locale,
  live = JOB_LANGUAGES_LIVE,
): ContentLang[] | null {
  const chosen = saved && saved.length > 0 ? saved : live ? defaultJobLangs(ui) : null;
  if (!chosen) return null;
  const kept = CONTENT_LANGS.filter((lang) => chosen.includes(lang));
  return kept.length === CONTENT_LANGS.length ? null : kept;
}
