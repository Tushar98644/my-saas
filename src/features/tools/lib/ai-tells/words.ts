import DATA from "@/data/tools/ai-tells.json";
import type { ContentLang } from "@/i18n/languages";

// A stem matches any word it starts: "leverag" finds leveraged. German nouns have a capital.
export type AiTellWords = {
  words: readonly string[];
  tails: readonly string[];
};

export const AI_TELLS: Record<ContentLang, AiTellWords> = DATA;
