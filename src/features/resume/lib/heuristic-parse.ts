import { ResumeSchema } from "@/features/resume/lib/validation";
import { parseText, resumeInput, summaryOnly } from "./heuristic-parse/read";
import { withDetectedLang } from "./lang";
import type { Resume } from "./schema";

export function heuristicParse(text: string, now = Date.now()): Resume {
  const input = resumeInput(text);
  try {
    const parsed = ResumeSchema.safeParse(parseText(input, now));
    if (parsed.success) return withDetectedLang(parsed.data);
  } catch {
    // Fall through: a parser bug must never break an import.
  }
  return summaryOnly(input, now);
}
