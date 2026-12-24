import type { Locale } from "@/i18n/config";
import { languageOf } from "@/i18n/detect";
import type { ContentLang } from "@/i18n/languages";

export type Languages = { resume: ContentLang; ui: Locale; post?: ContentLang };

export function isAllEnglish({ resume, ui, post }: Languages): boolean {
  return resume === "en" && ui === "en" && (post === undefined || post === "en");
}

export function languagesTag(languages: Languages): string {
  if (isAllEnglish(languages)) return "";
  const post = languages.post ? ` post="${languages.post}"` : "";
  return `<languages resume="${languages.resume}" ui="${languages.ui}"${post}/>`;
}

export function postLanguage(jobText: string, resume: ContentLang): ContentLang {
  return languageOf(jobText, resume);
}

export function guardLangs(...langs: (ContentLang | undefined)[]): ContentLang[] {
  return [...new Set(langs.filter((lang): lang is ContentLang => lang !== undefined))];
}
