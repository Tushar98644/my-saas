import DATA from "@/data/tools/ai-tells.json";
import type { ContentLang } from "@/i18n/languages";

// Words and habits readers link to AI-written resumes. A stem matches any word it starts, so "leverag" finds leveraged,
// and shows it with the stem's own first letter (German nouns have a capital).
export type AiTellWords = {
  words: readonly string[];
  // A line that ends in ", <word> ..." the way AI tacks on a vague result.
  tails: readonly string[];
};

export const AI_TELLS: Record<ContentLang, AiTellWords> = DATA;
