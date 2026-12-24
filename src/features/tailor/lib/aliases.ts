import ALIASES from "@/data/resume/token-aliases.json";

const words = (text: string): readonly string[] => text.split(" ");

// "kubernetes" is listed so the plural rule can't shorten it to "kubernete" and break "k8s".
export const TOKEN_ALIASES: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries(ALIASES.tokens).map(([token, to]) => [token, words(to)]),
);

// "java script" stops "Java" matching it; "node js" stops "js" becoming "javascript".
export const PHRASE_ALIASES: readonly (readonly [readonly string[], readonly string[]])[] =
  Object.entries(ALIASES.phrases).map(([from, to]) => [words(from), words(to)]);

export const AMBIGUOUS_WORDS: ReadonlyMap<string, { canonical: string; spelling: string }> =
  new Map(Object.entries(ALIASES.ambiguous));
