import type { ContentLang } from "@/i18n/languages";

export type PhraseIndex = ReadonlyMap<string, readonly string[][]>;
export type VagueKind = "count" | "list" | "thing";

type MethodLead = { word: string; next: (word: string) => boolean };

export type LintLanguage = {
  lang: ContentLang;
  openerSkips: ReadonlySet<string>;
  elisions: boolean;
  abbreviations: ReadonlySet<string>;
  stock?: PhraseIndex;
  duty?: PhraseIndex;
  weakStart?: PhraseIndex;
  firstPerson?: { words: ReadonlySet<string>; team: ReadonlySet<string> };
  result?: {
    words: ReadonlySet<string>;
    phrases: PhraseIndex;
    suffixes: readonly string[];
    openers: ReadonlySet<string>;
  };
  method?: {
    words: ReadonlySet<string>;
    phrases: PhraseIndex;
    gerund: RegExp | null;
    lead: MethodLead | null;
  };
  numberWords?: ReadonlySet<string>;
  vague?: {
    index: PhraseIndex;
    kinds: ReadonlyMap<string, VagueKind>;
    dotted: ReadonlySet<string>;
  };
  tense?: { pastOf: ReadonlyMap<string, string> };
  passive?: {
    auxiliaries: ReadonlySet<string>;
    irregular: ReadonlySet<string>;
    notPassive: ReadonlySet<string>;
  };
  romanNumeralContext?: ReadonlySet<string>;
};

export function fold(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase();
}

export const ELIDED = /^(?:c|d|j|l|m|n|qu|s|t|jusqu|lorsqu|puisqu)$/;

function phraseWords(phrase: string): string[] {
  return fold(phrase)
    .replaceAll("’", "'")
    .split(" ")
    .flatMap((word) => {
      const [head = "", ...rest] = word.split("'");
      return rest.length === 1 && ELIDED.test(head) ? [`${head}'`, rest[0] ?? ""] : [word];
    })
    .filter(Boolean);
}

export function wordSet(list: string): ReadonlySet<string> {
  return new Set(fold(list).trim().split(/\s+/));
}

export function indexPhrases(phrases: readonly string[]): PhraseIndex {
  const index = new Map<string, string[][]>();
  for (const phrase of phrases) {
    const words = phraseWords(phrase);
    const first = words[0] ?? "";
    index.set(first, [...(index.get(first) ?? []), words]);
  }
  for (const list of index.values()) list.sort((a, b) => b.length - a.length);
  return index;
}

export function vagueOf(
  lists: Record<VagueKind, readonly string[]>,
  dotted: readonly string[],
): NonNullable<LintLanguage["vague"]> {
  const all = [...lists.count, ...lists.list, ...lists.thing];
  const kinds = new Map<string, VagueKind>();
  for (const kind of ["count", "list", "thing"] as const) {
    for (const phrase of lists[kind]) kinds.set(phraseWords(phrase).join(" "), kind);
  }
  return { index: indexPhrases(all), kinds, dotted: new Set(dotted) };
}
