import LABELS from "@/data/resume/labels.json";
import type { ContentLang } from "@/i18n/languages";
import {
  EXTRA_KIND_LABELS,
  SECTION_LABELS,
  type ExtraKind,
  type ExtraSection,
  type Resume,
  type SectionKey,
} from "./schema";

const ADDITIONAL = "Additional information";

const SECTION_HEADINGS: Record<ContentLang, Record<SectionKey, string>> = {
  en: SECTION_LABELS,
  ...LABELS.sections,
};

const EXTRA_HEADINGS: Record<ContentLang, Record<ExtraKind, string>> = {
  en: { ...EXTRA_KIND_LABELS, custom: ADDITIONAL },
  ...LABELS.extras,
};

const DOCUMENT_TITLES: Record<ContentLang, { resume: string; letter: string }> = LABELS.titles;

export function sectionHeadingIn(key: SectionKey, lang: ContentLang): string {
  return SECTION_HEADINGS[lang][key];
}

export function extraHeadingIn(kind: ExtraKind, lang: ContentLang): string {
  return EXTRA_HEADINGS[lang][kind];
}

export function documentTitles(lang: ContentLang): { resume: string; letter: string } {
  return DOCUMENT_TITLES[lang];
}

export function sectionHeading(resume: Resume, key: SectionKey, lang: ContentLang): string {
  const own = resume.sectionTitles?.[key]?.trim();
  if (own && (lang === "en" || own !== SECTION_LABELS[key])) return own;
  return sectionHeadingIn(key, lang);
}

export function extraHeading(section: ExtraSection, lang: ContentLang): string {
  const own = section.title.trim();
  const englishDefault = own === EXTRA_KIND_LABELS[section.kind] || own === ADDITIONAL;
  if (own && (lang === "en" || !englishDefault)) return own;
  return extraHeadingIn(section.kind, lang);
}
