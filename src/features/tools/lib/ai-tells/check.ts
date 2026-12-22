import type { ContentLang } from "@/i18n/languages";
import { AI_TELLS } from "./words";

export const AI_CHECK_MAX_CHARS = 20_000;

type AiWordHit = { word: string; count: number; lines: number[] };

export type AiCheck = {
  words: AiWordHit[];
  // Lines (numbered from 1) that end in a vague tacked-on result, and the words of it.
  tails: { line: number; text: string }[];
  dashes: number;
  lines: number;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function stemPattern(stem: string): RegExp {
  const body = stem.split(/\s+/).map(escape).join("\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}[\\p{L}-]*`, "giu");
}

// Em dashes, and spaced en dashes used the same way. One after a number is a date range (Jan 2021 – Present).
const DASHES = /(?<!\d\s?)—|(?<!\d)\s–\s/g;

// A tacked-on result stops with its sentence, not at the dots of "z. B." or "approx. 30%".
const SENTENCE_END = /;|(?<!\b\p{L})[.!?](?=\s+\p{Lu}|\s*$)/u;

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
  const tailLines: AiCheck["tails"] = [];
  let dashes = 0;
  lines.forEach((line, index) => {
    const number = index + 1;
    for (const stem of words) {
      for (const match of line.matchAll(stemPattern(stem))) {
        // In small letters, but a German noun keeps its capital: its stem is written with one.
        const word = stem[0]! + match[0].slice(1).toLowerCase();
        const hit = hits.get(word) ?? { word, count: 0, lines: [] };
        hit.count += 1;
        if (!hit.lines.includes(number)) hit.lines.push(number);
        hits.set(word, hit);
      }
    }
    const tail = tailPattern.exec(line);
    if (tail) {
      const [text] = line.slice(tail.index + 1).split(SENTENCE_END);
      tailLines.push({ line: number, text: text!.trim() });
    }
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
  return check.words.length + check.tails.length + (check.dashes > DASH_HABIT ? 1 : 0);
}
