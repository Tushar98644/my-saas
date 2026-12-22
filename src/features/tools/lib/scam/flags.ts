import DATA from "@/data/tools/scam-phrases.json";
import type { ContentLang } from "@/i18n/languages";

// Signs that consumer agencies (FTC, Action Fraud and others) list for fake job posts and offers.
const SCAM_FLAGS = [
  "money",
  "personal",
  "chat",
  "freeEmail",
  "pay",
  "urgency",
  "noInterview",
  "riskyRole",
] as const;
type ScamFlag = (typeof SCAM_FLAGS)[number];

// Lowercase whole words or phrases; a trailing s is allowed, so "fee" also finds "fees".
const PHRASES: Record<ContentLang, Partial<Record<ScamFlag, readonly string[]>>> = DATA;

// Free mail on a company's job post or offer; the address itself is found, not guessed.
const FREE_EMAIL =
  /[\w.+-]+@(?:gmail|googlemail|yahoo|ymail|hotmail|outlook|live|aol|icloud|proton|protonmail|gmx|web|mail|yandex)\.[a-z]{2,}(?:\.[a-z]{2,})?/gi;

export const SCAM_MAX_CHARS = 20_000;

export type ScamHit = { flag: ScamFlag; found: string[] };

// The words found are the text's own. Fake recruiters write in English everywhere, so English is always looked for too.
export function checkScamFlags(text: string, lang: ContentLang): ScamHit[] {
  // A pasted email breaks its lines anywhere and curls its apostrophes; the phrases do neither.
  const body = text.slice(0, SCAM_MAX_CHARS).replace(/\s+/g, " ").replace(/[‘’]/g, "'");
  const hits: ScamHit[] = [];
  for (const flag of SCAM_FLAGS) {
    const found =
      flag === "freeEmail"
        ? (body.match(FREE_EMAIL) ?? [])
        : [...(PHRASES[lang][flag] ?? []), ...(PHRASES.en[flag] ?? [])].flatMap(
            (phrase) =>
              body.match(
                new RegExp(
                  `(?<![\\p{L}\\p{N}])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?(?![\\p{L}\\p{N}])`,
                  "iu",
                ),
              )?.[0] ?? [],
          );
    if (found.length) hits.push({ flag, found: [...new Set(found)] });
  }
  return hits;
}
