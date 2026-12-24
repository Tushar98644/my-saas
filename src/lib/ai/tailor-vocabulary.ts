import WORDS from "@/data/resume/tailor-vocabulary.json";

export const STOPWORDS: ReadonlySet<string> = new Set(WORDS.stopwords.split(" "));

export const COMMON_SKILLS: readonly string[] = Object.values(WORDS.skills).flatMap((group) =>
  group.split(", "),
);

export const EXACT_CASE_SKILLS: ReadonlySet<string> = new Set(WORDS.exactCase.split(" "));
