import type { ContentLang } from "@/i18n/languages";
import { AI_TELLS } from "./words";

export const AI_CHECK_MAX_CHARS = 20_000;

export type AiWordHit = { word: string; count: number; lines: number[] };

export type AiCheck = {
  words: AiWordHit[];
  // Line numbers (from 1) that end in a vague tacked-on result.
  tails: number[];
  dashes: number;
  lines: number;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function stemPattern(stem: string): RegExp {
  const body = stem.split(/\s+/).map(escape).join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}[\\p{L}-]*`, "giu");
}

// Em dashes, and spaced en dashes used the same way; a plain hyphen in a date range doesn't count.
const DASHES = /—|\s–\s/g;

// Paragraphs AI writes come in one long line, so a dash count only flags a habit past this many.
export const DASH_HABIT = 2;

export function checkAiTells(text: string, lang: ContentLang): AiCheck {
  const { words, tails } = AI_TELLS[lang];
  const lines = text.slice(0, AI_CHECK_MAX_CHARS).split(/\r?\n/);
  const hits = new Map<string, AiWordHit>();
  const tailPattern = new RegExp(
    `,\\s*(?:${tails.map((tail) => escape(tail).replace(/\s+/g, "\\s+")).join("|")})(?![\\p{L}])`,
    "iu",
  );
  const tailLines: number[] = [];
  let dashes = 0;
  lines.forEach((line, index) => {
    const number = index + 1;
    for (const stem of words) {
      for (const match of line.matchAll(stemPattern(stem))) {
        const word = match[0].toLowerCase();
        const hit = hits.get(word) ?? { word, count: 0, lines: [] };
        hit.count += 1;
        if (!hit.lines.includes(number)) hit.lines.push(number);
        hits.set(word, hit);
      }
    }
    if (tailPattern.test(line)) tailLines.push(number);
    dashes += line.match(DASHES)?.length ?? 0;
  });
  return {
    words: [...hits.values()].sort((a, b) => b.count - a.count || a.word.localeCompare(b.word)),
    tails: tailLines,
    dashes,
    lines: lines.filter((line) => line.trim()).length,
  };
}

export function aiTellCount(check: AiCheck): number {
  return check.words.length + (check.tails.length ? 1 : 0) + (check.dashes > DASH_HABIT ? 1 : 0);
}
