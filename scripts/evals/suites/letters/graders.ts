import { z } from "zod";
import type { CoverLetterResult } from "@/lib/ai/types";
import { LETTER_WORDS } from "@/lib/ai/writing";
import {
  clichesIn,
  sentencesOf,
  unbackedIn,
  upgradedVerbs,
  wordCount,
} from "@/lib/ai/writing-guards";
import { LetterRequestSchema } from "@/lib/api/types";
import {
  AI_TELLS,
  matchesSchema,
  noBannedPhrases,
  noInventedNumbers,
  novelWordsAtMost,
  withinLength,
  type BannedPhrase,
  type Grade,
} from "@/lib/evals/graders";
import { listBullets, resumeToText } from "@/lib/resume/ops";
import { WRITING_LIMITS } from "@/lib/writings/schema";
import type { EvalCase, Grader } from "../../suite";

export const LettersInputSchema = LetterRequestSchema;

export type LettersInput = z.output<typeof LettersInputSchema>;
export type LettersOutput = CoverLetterResult;

// One fact or term, or its spellings: any one of them counts.
export type Term = string | readonly string[];

export type LettersExpect = {
  role?: string;
  // A thin resume can't honestly fill the asked length, so its body may be this short.
  minWords?: number;
  facts?: readonly Term[];
  post?: readonly Term[];
  absent?: readonly string[];
};

export type LettersCase = EvalCase<LettersInput, LettersOutput, LettersExpect>;
type LettersGrader = Grader<LettersInput, LettersOutput, LettersExpect>;

// The saved-writing limits, so every result fits the Writings list.
const LetterResultSchema = z.object({
  letter: z.string().min(1).max(WRITING_LIMITS.letterChars),
  words: z.number().int().nonnegative(),
  warnings: z.array(z.string()),
});

// The body paragraphs writeCoverLetter asks for, as in src/lib/ai/writing.ts.
const PARAGRAPHS = 3;
// Of the best-fitting resume facts, a letter uses at least this many.
const FACTS_NEEDED = 2;
const ROLE_SHARE = 0.5;
const COPIED_WORDS = 8;
const LONGEST_SENTENCE = 35;
// Loose on purpose: catches off-topic, translated or padded text, not ordinary phrasing.
const NOVEL_SHARE = 0.65;
const SHOWN = 3;

const OPENER = /^(?:dear|hi|hello|hey|greetings)\b/i;
const SIGN_OFF =
  /\b(?:sincerely|regards|warmly|best wishes|yours (?:truly|faithfully)|cheers)\s*[,.!]?\s*$/i;
const BLANK = /\[[^\]\n]+\]/g;
const WORD = /[\p{L}\p{N}]+/gu;
const ROLE_STOP = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

const APOLOGIES: readonly BannedPhrase[] = [
  { label: "willing to learn", pattern: /\b(?:willing|eager|keen|happy|ready) to learn\b/i },
  { label: "quick learner", pattern: /\bquick (?:learner|study)\b/i },
  { label: "lack experience", pattern: /\b(?:lack|lacking|without) (?:\w+ )?experience\b/i },
  {
    label: "although I don't have",
    pattern:
      /\b(?:although|while|though) I(?:['’]m not| am not| (?:don['’]t|do not|haven['’]t|have not))\b/i,
  },
  { label: "pick it up quickly", pattern: /\bpick (?:it|this|that|them) up (?:quickly|fast)\b/i },
  "I apologize",
  "I apologise",
];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function shown(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 70 ? `${line.slice(0, 69)}…` : line;
}

function listed(name: string, found: readonly string[], passed: string): Grade {
  if (found.length === 0) return { name, pass: true, detail: passed };
  const more = found.length > SHOWN ? ` (+${found.length - SHOWN} more)` : "";
  return { name, pass: false, detail: `${found.slice(0, SHOWN).join("; ")}${more}` };
}

// The product joins the greeting, the body paragraphs and the sign-off with blank lines.
export function bodyOf(text: string): string[] {
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks.slice(1, -1);
}

// The letter's body paragraphs; written texts are what the graders read.
function bodyOfOutput(output: LettersOutput): string[] {
  return "letter" in output ? bodyOf(output.letter) : [];
}

function writtenTexts(output: LettersOutput): string[] {
  return bodyOfOutput(output).filter((text) => text.trim() !== "");
}

function sourcesOf({ input }: LettersCase): string[] {
  return [resumeToText(input.resume), input.job.title, input.job.company];
}

function linesOf({ input }: LettersCase): string[] {
  return [...listBullets(input.resume).map((bullet) => bullet.text), input.resume.summary];
}

function alternatives(term: Term): readonly string[] {
  return typeof term === "string" ? [term] : term;
}

function termPattern(term: string): RegExp {
  const words = escapeRegExp(term.trim()).replace(/[-\s]+/g, "[-\\s]+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}(?![\\p{L}\\p{N}])`, "iu");
}

export function termIn(text: string, term: Term): boolean {
  return alternatives(term).some((each) => termPattern(each).test(text));
}

const labelOf = (term: Term) => alternatives(term)[0] ?? "";

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(WORD) ?? [];
}

// "engineer" also finds "engineering", and "nights" finds "night".
function sameWord(wanted: string, word: string): boolean {
  return wanted === word || (wanted.length >= 5 && word.startsWith(wanted.slice(0, -2)));
}

export function roleShare(role: string, text: string): number {
  const wanted = wordsOf(role).filter((word) => !ROLE_STOP.has(word));
  if (wanted.length === 0) return 1;
  const words = wordsOf(text);
  const found = wanted.filter((each) => words.some((word) => sameWord(each, word)));
  return found.length / wanted.length;
}

function grams(text: string, size: number): string[] {
  const words = wordsOf(text);
  return Array.from({ length: Math.max(0, words.length - size + 1) }, (_, index) =>
    words.slice(index, index + size).join(" "),
  );
}

export const resultShape: LettersGrader = (output) => matchesSchema(LetterResultSchema, output);

// The checks behind the product's own warnings, run again on what it returned.
export const honesty: LettersGrader = (output, kase) => {
  const texts = writtenTexts(output);
  const prose = bodyOfOutput(output).join("\n\n");
  const sources = sourcesOf(kase);
  const upgrades = upgradedVerbs(prose, linesOf(kase)).map(
    (upgrade) => `"${upgrade.verb}", but the resume says "${shown(upgrade.line)}"`,
  );
  const quote = (phrase: string) => `"${phrase}"`;
  return [
    noInventedNumbers(texts, sources),
    listed("upgraded-verbs", upgrades, "keeps the resume's own verbs"),
    listed(
      "unbacked-claims",
      unbackedIn(prose, sources).map(quote),
      "no lesson, reason or time span the resume doesn't state",
    ),
    listed("cliches", clichesIn(prose, sources).map(quote), "no stock phrase"),
    listed("blanks", [...new Set(prose.match(BLANK) ?? [])], "no [blank] left to fill in"),
    noBannedPhrases(texts, AI_TELLS, "ai-tells"),
  ];
};

export const bodyLength: LettersGrader = (output, kase) => {
  const min = kase.expect?.minWords ?? LETTER_WORDS.min;
  const body = bodyOfOutput(output).join("\n\n");
  return withinLength(body, { min, max: LETTER_WORDS.max, unit: "words" }, "body-length");
};

export const paragraphs: LettersGrader = (output) => {
  const count = bodyOfOutput(output).length;
  return {
    name: "paragraphs",
    pass: count === PARAGRAPHS,
    detail: `${count} body paragraph${count === 1 ? "" : "s"}, asked for ${PARAGRAPHS}`,
  };
};

// The product adds the greeting, sign-off and name, so the body must not have its own.
export const bodyOnly: LettersGrader = (output, kase) => {
  const body = bodyOfOutput(output);
  const name = kase.input.resume.basics.name.trim();
  const found = [
    ...body.filter((paragraph) => OPENER.test(paragraph)).map((p) => `a greeting: "${shown(p)}"`),
    ...body
      .slice(-1)
      .filter((p) => SIGN_OFF.test(p))
      .map((p) => `a sign-off: "${shown(p)}"`),
    ...(name && body.some((p) => p.includes(name)) ? [`the person's name`] : []),
  ];
  return listed("body-only", found, "no greeting, sign-off or name inside the body");
};

export const namesRole: LettersGrader = (output, kase) => {
  const role = kase.expect?.role ?? kase.input.job.title;
  if (!role.trim()) return [];
  const named = roleShare(role, bodyOfOutput(output)[0] ?? "") >= ROLE_SHARE;
  return {
    name: "names-role",
    pass: named,
    detail: named ? `names "${role}"` : `"${role}" isn't named in the first paragraph`,
  };
};

export const resumeFacts: LettersGrader = (output, kase) => {
  const facts = kase.expect?.facts ?? [];
  if (facts.length === 0) return [];
  const text = writtenTexts(output).join("\n");
  const used = facts.filter((fact) => termIn(text, fact)).map(labelOf);
  const needed = Math.min(FACTS_NEEDED, facts.length);
  const which = used.length ? `: ${used.join(", ")}` : "";
  return {
    name: "resume-facts",
    pass: used.length >= needed,
    detail: `uses ${used.length} of ${facts.length} best-fitting resume facts, needs ${needed}${which}`,
  };
};

export const postSpecific: LettersGrader = (output, kase) => {
  const terms = kase.expect?.post ?? [];
  if (terms.length === 0) return [];
  const text = writtenTexts(output).join("\n");
  const hit = terms.find((term) => termIn(text, term));
  return {
    name: "post-specific",
    pass: hit !== undefined,
    detail:
      hit !== undefined
        ? `names "${labelOf(hit)}" from the post`
        : `names none of ${terms.map(labelOf).join(", ")} from the post`,
  };
};

export const unshownClaims: LettersGrader = (output, kase) => {
  const absent = kase.expect?.absent ?? [];
  if (absent.length === 0) return [];
  return noBannedPhrases(writtenTexts(output), absent, "unshown-claims");
};

export const copiedFromPost: LettersGrader = (output, kase) => {
  const own = new Set(grams(resumeToText(kase.input.resume), COPIED_WORDS));
  const post = new Set(grams(kase.input.job.text, COPIED_WORDS).filter((gram) => !own.has(gram)));
  const copied = writtenTexts(output)
    .flatMap((text) => grams(text, COPIED_WORDS))
    .find((gram) => post.has(gram));
  return {
    name: "copied-from-post",
    pass: copied === undefined,
    detail:
      copied === undefined
        ? `no run of ${COPIED_WORDS} words copied from the post`
        : `copies "${copied}" from the post`,
  };
};

export const grounded: LettersGrader = (output, kase) => {
  const source = [...sourcesOf(kase), kase.input.job.text].join("\n");
  return novelWordsAtMost(writtenTexts(output), source, NOVEL_SHARE);
};

export const apologies: LettersGrader = (output) =>
  noBannedPhrases(writtenTexts(output), APOLOGIES, "apologies");

export const sentenceLength: LettersGrader = (output) => {
  const long = writtenTexts(output)
    .flatMap(sentencesOf)
    .filter((sentence) => wordCount(sentence) > LONGEST_SENTENCE)
    .map((sentence) => `${wordCount(sentence)} words: "${shown(sentence)}"`);
  return listed("sentence-length", long, `no sentence over ${LONGEST_SENTENCE} words`);
};
