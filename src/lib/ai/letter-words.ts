import WORDS from "@/data/resume/letter-words.json";
import type { ContentLang } from "@/i18n/languages";

export type LetterWords = {
  dear: (company: string) => string;
  regards: string;
  closingComma: boolean;
};

export function letterWords(lang: ContentLang = "en"): LetterWords {
  const { dear, dearAnyone, regards, closingComma } = WORDS[lang];
  return {
    dear: (company) => (company ? dear.replace("{company}", () => company) : dearAnyone),
    regards,
    closingComma,
  };
}
