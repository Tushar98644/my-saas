import { TEXT_LIMITS } from "@/config/plans";
import {
  bulletText,
  classifyHeading,
  extraKindOf,
  splitInlineHeading,
} from "@/features/resume/lib/sections";
import { heuristicParse } from "@/features/resume/lib/heuristic-parse";
import { findInLines, summarize, type MatchCheck, type MatchLine } from "./check";
import type { RecruiterCheck } from "@/features/resume/lib/checks/types";
import {
  fileFacts,
  fileFixText,
  resumeFacts,
  scoreFacts,
  type FileFixWords,
  type JobFacts,
} from "./facts";
import { readPost } from "./post";
import { matchScore, type MatchScore } from "./score";
import { namesLanguage } from "./vocabulary";

const TOP = "Top of your resume";
const MIN_PROSE_WORDS = 8;

function isProse(text: string): boolean {
  if (/[.!?]$/u.test(text)) return true;
  return !/[|@•·]/u.test(text) && text.split(" ").length >= MIN_PROSE_WORDS;
}

function placeName(heading: string, top: string): string {
  const text = heading.replace(/^[\s#*_|=~:•·-]+|[\s#*_|=~:•·-]+$/gu, "").replace(/\s+/g, " ");
  if (!text) return top;
  return text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text;
}

const SENTENCE_THEN_LABEL = /(?<=[.!?]) (?=[^.!?:\t]{2,40}: )/gu;

function segments(line: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (const { index } of line.matchAll(SENTENCE_THEN_LABEL)) {
    if (!splitInlineHeading(line.slice(index + 1))) continue;
    parts.push(line.slice(start, index));
    start = index + 1;
  }
  parts.push(line.slice(start));
  return parts;
}

export function resumeTextLines(resumeText: string, top = TOP): MatchLine[] {
  const lines: MatchLine[] = [];
  let place = top;
  let listing = false;
  let languages = false;
  for (const raw of resumeText.slice(0, TEXT_LIMITS.resumeChars).split(/\r\n?|\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const kind = classifyHeading(line);
    if (kind) {
      place = placeName(line, top);
      languages = extraKindOf(line) === "languages";
      listing = kind === "skills" || languages;
      continue;
    }
    for (const part of segments(line)) {
      const inline = splitInlineHeading(part);
      const text = bulletText(part) ?? part;
      if (inline) {
        const spoken = extraKindOf(`${inline.label}:`) === "languages";
        const inList = inline.kind === "skills" || spoken;
        const shown = !inList || (spoken && namesLanguage(inline.rest));
        lines.push({ text, place: placeName(inline.label, top), shown });
        continue;
      }
      const shown = place === top ? isProse(text) : !listing || (languages && namesLanguage(text));
      lines.push({ text, place, shown });
    }
  }
  return lines;
}

export function matchCheckFromText(resumeText: string, jobText: string, top = TOP): MatchCheck {
  return matchFromText(resumeText, jobText, { top, score: false }).check;
}

export type MatchFromTextOptions = {
  top?: string;
  job?: JobFacts;
  file?: { checks: readonly RecruiterCheck[]; fixes?: FileFixWords } | null;
  now?: number;
  score?: boolean;
};

export type MatchWithScore = { check: MatchCheck; score: MatchScore | null };

export function matchFromText(
  resumeText: string,
  jobText: string,
  { top = TOP, job = {}, file = null, now = Date.now(), score = true }: MatchFromTextOptions = {},
): MatchWithScore {
  const lines = resumeTextLines(resumeText, top);
  const post = readPost(jobText);
  const check = summarize(post, (term) => findInLines(term.terms, lines));
  if (!score) return { check, score: null };
  const text = resumeText.slice(0, TEXT_LIMITS.resumeChars);
  const resume = resumeFacts(heuristicParse(text, now), now, text);
  const checks = file ? fileFacts(file.checks, fileFixText(file.fixes)) : null;
  return { check, score: matchScore(scoreFacts(check, post, jobText, resume, job, checks)) };
}
