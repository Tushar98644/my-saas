import DE from "@/data/resume/lint/de.json";
import EN from "@/data/resume/lint/en.json";
import ES from "@/data/resume/lint/es.json";
import FR from "@/data/resume/lint/fr.json";
import PT from "@/data/resume/lint/pt.json";
import type { ContentLang } from "@/i18n/languages";
import { fold, indexPhrases, vagueOf, wordSet, type LintLanguage } from "./types";

// The word lists are src/data/resume/lint/<lang>.json: a string is a set of words, a list holds phrases. CVs in the
// other four languages often lead with a noun ("Gestión de…", "Leitung von…"), which reads as strong, not weak. Pronouns
// that belong to verbs ("me especialicé", "je m'occupe") stay out of firstPerson.
type Words = Omit<typeof EN, "tense" | "passive" | "romanNumeralContext" | "result" | "method"> & {
  result: { words: string; phrases: string[]; suffixes: string[]; openers: string };
  method: { words: string; phrases: string[] };
};

function pack(
  lang: ContentLang,
  words: Words,
  rules: Pick<NonNullable<LintLanguage["method"]>, "gerund" | "lead">,
): LintLanguage {
  const { firstPerson, result, method, vague } = words;
  return {
    lang,
    openerSkips: wordSet(words.openerSkips),
    elisions: words.elisions,
    abbreviations: wordSet(words.abbreviations),
    stock: indexPhrases(words.stock),
    duty: indexPhrases(words.duty),
    weakStart: indexPhrases(words.weakStart),
    firstPerson: { words: wordSet(firstPerson.words), team: wordSet(firstPerson.team) },
    result: {
      words: wordSet(result.words),
      phrases: indexPhrases(result.phrases),
      suffixes: result.suffixes.map(fold),
      openers: wordSet(result.openers),
    },
    method: { words: wordSet(method.words), phrases: indexPhrases(method.phrases), ...rules },
    numberWords: wordSet(words.numberWords),
    vague: vagueOf(vague, vague.dotted),
  };
}

// "build:built" is a verb and its past; a verb alone is regular.
function indexTenses(list: string): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const entry of list.trim().split(/\s+/)) {
    const [base = "", irregular] = entry.split(":");
    const stem = /[^aeiou]y$/.test(base) ? base.slice(0, -1) : base;
    const past =
      irregular ?? (base.endsWith("e") ? `${base}d` : stem === base ? `${base}ed` : `${stem}ied`);
    const doubled = /^[^aeiou]+[aeiou][^aeiouwxy]$/.test(base);
    const gerund = doubled
      ? `${base}${base.slice(-1)}ing`
      : /[^e]e$/.test(base)
        ? `${base.slice(0, -1)}ing`
        : `${base}ing`;
    const third = /(?:s|sh|ch|x|z|o)$/.test(base)
      ? `${base}es`
      : stem === base
        ? `${base}s`
        : `${stem}ies`;
    for (const form of [base, third, gerund]) map.set(form, past);
  }
  return map;
}

export const LINT_LANGUAGES: Record<ContentLang, LintLanguage> = {
  en: {
    ...pack("en", EN, {
      gerund: /^.{2,}ing$/u,
      lead: { word: "by", next: (word) => !/^\p{N}/u.test(word) },
    }),
    tense: { pastOf: indexTenses(EN.tense.pastOf) },
    passive: {
      auxiliaries: wordSet(EN.passive.auxiliaries),
      irregular: wordSet(EN.passive.irregular),
      notPassive: wordSet(EN.passive.notPassive),
    },
    romanNumeralContext: wordSet(EN.romanNumeralContext),
  },
  es: pack("es", ES, {
    gerund: /^(?!(?:cuando|comando|mando)$).{2,}(?:ando|iendo|yendo)$/u,
    lead: null,
  }),
  pt: pack("pt", PT, {
    gerund: /^(?!(?:quando|comando|mando)$).{2,}(?:ando|endo|indo)$/u,
    lead: null,
  }),
  fr: pack("fr", FR, {
    gerund: null,
    lead: { word: "en", next: (word) => /^\p{L}{3,}ant$/u.test(word) },
  }),
  de: pack("de", DE, { gerund: null, lead: null }),
};
