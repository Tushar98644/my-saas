import type { ContentLang } from "@/lib/i18n/languages";

// The words Otto adds around a cover letter, in the language it's written in.
export type LetterWords = {
  dear: (company: string) => string;
  regards: string;
  // German closings take no comma: "Mit freundlichen Grüßen".
  closingComma: boolean;
};

const LETTER_WORDS: Record<ContentLang, LetterWords> = {
  en: {
    dear: (company) => (company ? `Dear ${company} team,` : "Dear hiring team,"),
    regards: "Best regards",
    closingComma: true,
  },
  es: {
    dear: (company) =>
      company ? `Estimado equipo de ${company}:` : "Estimado equipo de selección:",
    regards: "Saludos cordiales",
    closingComma: true,
  },
  pt: {
    dear: (company) => (company ? `Prezada equipe ${company},` : "Prezada equipe de recrutamento,"),
    regards: "Atenciosamente",
    closingComma: true,
  },
  fr: {
    dear: () => "Madame, Monsieur,",
    regards: "Cordialement",
    closingComma: true,
  },
  de: {
    dear: (company) =>
      company ? `Sehr geehrtes Team von ${company},` : "Sehr geehrte Damen und Herren,",
    regards: "Mit freundlichen Grüßen",
    closingComma: false,
  },
};

export function letterWords(lang: ContentLang = "en"): LetterWords {
  return LETTER_WORDS[lang];
}
