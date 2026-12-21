import { z } from "zod";
import { TEXT_LIMITS } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { aiEnabled } from "@/lib/env";
import type { ContentLang } from "@/i18n/languages";
import { log } from "@/lib/log";
import { resumeLang } from "@/features/resume/lib/lang";
import { listBullets, resumeToText } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { runStructured, type AITask } from "./client";
import type { NumberLangs } from "./guards";
import { guardLangs, languagesTag, postLanguage, type Languages } from "./languages";
import { letterWords } from "./letter-words";
import { ANSWER_SYSTEM_PROMPT, LETTER_SYSTEM_PROMPT } from "./prompts";
import { redactResume, redactorFor, type Redactor } from "./redact";
import type { JobLike, JobLikeKind } from "@/lib/api/types";
import { clip, MAX_RESUME_CHARS, oneLine, tag, type DataTag } from "./text";
import { AIError, type AnswerResult, type CoverLetterResult, type WritingInput } from "./types";
import { demoAnswer, demoLetter } from "./writing-demo";
import {
  checkProse,
  clichesIn,
  clipToWords,
  dropClichedSentences,
  problemScore,
  retryNotes,
  unbackedIn,
  upgradedVerbs,
  wordCount,
  type ProseCheck,
} from "./writing-guards";
import { clicheWarning, fillInWarning, unbackedWarning, verbWarning } from "./warning-text";

export const LETTER_WORDS = { min: 150, max: 250 } as const;
export const ANSWER_WORDS = { min: 60, max: 150 } as const;
const QUESTION_CHARS = { min: 8, max: 500 } as const;
const JOB_FIELD_CHARS = 200;
const LETTER_FLOOR_WORDS = 110;
const ANSWER_FLOOR_WORDS = 45;
// One budget for both calls: the first may use all of it, and a retry starts only if it can finish.
const TOTAL_DEADLINE_MS = 50_000;
const MIN_RETRY_MS = 15_000;

const LetterOutputSchema = z.object({
  paragraphs: z.array(z.string()).describe("The letter body: 3 short paragraphs."),
});
const AnswerOutputSchema = z.object({ answer: z.string() });

type Range = { readonly min: number; readonly max: number };
type Piece = "letter" | "answer";
type Lengths = { range: Range; floor: number };

const STANDARD: Record<Piece, Lengths> = {
  letter: { range: LETTER_WORDS, floor: LETTER_FLOOR_WORDS },
  answer: { range: ANSWER_WORDS, floor: ANSWER_FLOOR_WORDS },
};

const TAG_START =
  /<(?=\s*\/?\s*(?:style|resume|role|line|answers|experience|job_post|question|languages)\b)/gi;

type Prepared = {
  job: WritingInput;
  shownText: string;
  redactor: Redactor;
  sources: string[];
  lines: string[];
  languages: Languages;
  // The resume's and the post's languages, which the guards read in.
  langs: NumberLangs;
};

// Swaps the "<" instead of deleting the tag, so the text around it can't join into a new one.
function defuseTags(text: string): string {
  return text.replace(TAG_START, "‹");
}

function prepare(resume: Resume, input: WritingInput, ui: Locale = "en"): Prepared {
  const job: WritingInput = {
    jobText: input.jobText.trim(),
    jobTitle: clip(oneLine(input.jobTitle), JOB_FIELD_CHARS),
    company: clip(oneLine(input.company), JOB_FIELD_CHARS),
  };
  if (job.jobText.length > TEXT_LIMITS.jobPostChars) {
    throw new AIError("too_long", `The job post is over ${TEXT_LIMITS.jobPostChars} characters`);
  }
  const resumeText = resumeToText(resume);
  if (resumeText.length > MAX_RESUME_CHARS) {
    throw new AIError("too_long", `The resume is over ${MAX_RESUME_CHARS} characters`);
  }
  const lines = [...listBullets(resume).map((bullet) => bullet.text), resume.summary];
  const redactor = redactorFor(resume);
  const shownText = resumeToText(redactResume(resume, redactor));
  const sources = [resumeText, job.jobTitle, job.company];
  const lang = resumeLang(resume);
  const languages: Languages = { resume: lang, ui, post: postLanguage(job.jobText, lang) };
  const langs = guardLangs(languages.resume, languages.post);
  return { job, shownText, redactor, sources, lines, languages, langs };
}

// A resume, post or question can't open or close a data tag of its own.
function dataTag(name: DataTag, body: string): string {
  return tag(name, defuseTags(body));
}

function userMessage(parts: readonly string[]): string {
  return parts.filter(Boolean).join("\n\n");
}

function postText(job: WritingInput): string {
  return [
    job.jobTitle && `Job title: ${job.jobTitle}`,
    job.company && `Company: ${job.company}`,
    job.jobText,
  ]
    .filter(Boolean)
    .join("\n");
}

function needsRetry(check: ProseCheck): boolean {
  return (
    check.cliches.length > 0 ||
    check.upgrades.length > 0 ||
    check.unbacked.length > 0 ||
    check.maskedNumbers > 0
  );
}

// polish() drops stock-phrase sentences, so a draft that stays full length without them is kept.
function clichesDropCleanly(check: ProseCheck, range: Range, prepared: Prepared): boolean {
  if (check.upgrades.length > 0 || check.unbacked.length > 0 || check.maskedNumbers > 0) {
    return false;
  }
  const { paragraphs, dropped } = dropClichedSentences(
    check.paragraphs,
    range.min,
    prepared.sources,
    prepared.langs,
  );
  return dropped > 0 && paragraphs.length === check.paragraphs.length;
}

type DraftRequest<T> = {
  task: AITask;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  paragraphs: (output: T) => string[];
  range: Range;
};

type Drafted<T> = { check: ProseCheck; output: T };

async function draft<T>(request: DraftRequest<T>, prepared: Prepared): Promise<Drafted<T>> {
  const started = Date.now();
  const call = async (user: string, deadlineMs: number): Promise<Drafted<T>> => {
    const output = await runStructured(
      { task: request.task, system: request.system, user, schema: request.schema, effort: "low" },
      { deadlineMs },
    );
    const paragraphs = request.paragraphs(output).map((text) => prepared.redactor.restore(text));
    return {
      check: checkProse(paragraphs, prepared.sources, prepared.lines, prepared.langs),
      output,
    };
  };
  const firstDraft = await call(request.user, TOTAL_DEADLINE_MS);
  const first = firstDraft.check;
  const left = TOTAL_DEADLINE_MS - (Date.now() - started);
  if (!needsRetry(first) || left < MIN_RETRY_MS) return firstDraft;
  if (clichesDropCleanly(first, request.range, prepared)) {
    log.info(`${request.task}.retry_skipped`, { cliches: first.cliches.length });
    return firstDraft;
  }

  const notes = retryNotes(first, request.range).map((note) => `- ${note}`);
  log.info(`${request.task}.retry`, {
    cliches: first.cliches.length,
    upgrades: first.upgrades.length,
    unbacked: first.unbacked.length,
    maskedNumbers: first.maskedNumbers,
  });
  const retry = ["A first draft had these problems. Write it again without them:", ...notes];
  try {
    // The notes quote resume lines, which can hold a link or an email.
    const notesText = prepared.redactor.redact(retry.join("\n"));
    const second = await call(`${request.user}\n\n${notesText}`, left);
    const better = problemScore(second.check, request.range) < problemScore(first, request.range);
    return better ? second : firstDraft;
  } catch (error) {
    if (!(error instanceof AIError)) throw error;
    log.warn(`${request.task}.retry_failed`, { code: error.code });
    return firstDraft;
  }
}

function quoted(text: string): string {
  const line = oneLine(text);
  return `“${line.length > 80 ? `${line.slice(0, 77).trimEnd()}…` : line}”`;
}

function warningsFor(text: string, prepared: Prepared, blankHint: string): string[] {
  const warnings: string[] = [];
  const blanks = [...new Set(text.match(/\[[^\]\n]+\]/g) ?? [])];
  if (blanks.length) warnings.push(fillInWarning(blanks, blankHint));
  for (const upgrade of upgradedVerbs(text, prepared.lines)) {
    warnings.push(verbWarning(upgrade.verb, quoted(upgrade.line)));
  }
  for (const phrase of unbackedIn(text, prepared.sources, prepared.langs)) {
    warnings.push(unbackedWarning(phrase));
  }
  const cliches = clichesIn(text, prepared.sources, prepared.langs);
  if (cliches.length) warnings.push(clicheWarning(cliches));
  return warnings;
}

function polish(check: ProseCheck, range: Range, floor: number, prepared: Prepared): string[] {
  const { paragraphs } = dropClichedSentences(
    check.paragraphs,
    floor,
    prepared.sources,
    prepared.langs,
  );
  const clipped = clipToWords(paragraphs, range.max);
  if (wordCount(clipped.join(" ")) === 0) {
    throw new AIError("invalid_output", "The AI model returned empty text");
  }
  return clipped;
}

const LIKE_LABELS: Record<JobLikeKind, string> = {
  role: "The role",
  company: "The company",
  place: "Where it is",
  skills: "The skills it uses",
};

// The parts of the job the person picked it for, one line each; empty when they picked none.
function likesTag(likes: readonly JobLike[]): string {
  const lines = [...new Map(likes.map((like) => [like.kind, like])).values()].map(
    (like) => `- ${LIKE_LABELS[like.kind]}: ${clip(oneLine(like.text), JOB_FIELD_CHARS)}`,
  );
  return lines.length > 0 ? dataTag("why_this_job", lines.join("\n")) : "";
}

function letterMessage(prepared: Prepared, likes: readonly JobLike[]): string {
  const why = likesTag(likes);
  return userMessage([
    languagesTag(prepared.languages),
    dataTag("resume", prepared.shownText),
    dataTag("job_post", postText(prepared.job)),
    why,
    why
      ? "The person picked this job for the parts inside <why_this_job> tags. Make those their reasons in paragraph 3, in plain words, saying only what the job post and resume support. Write the cover letter."
      : "Write the cover letter.",
  ]);
}

export function assembleLetter(
  paragraphs: readonly string[],
  name: string,
  company: string,
  lang: ContentLang = "en",
): string {
  const words = letterWords(lang);
  const greeting = words.dear(company);
  const closing = `${words.regards}${words.closingComma ? "," : ""}`;
  return [greeting, ...paragraphs, name ? `${closing}\n${name}` : closing].join("\n\n");
}

export type WritingOptions = { ui?: Locale; likes?: readonly JobLike[] };

export async function writeCoverLetter(
  resume: Resume,
  input: WritingInput,
  { ui, likes = [] }: WritingOptions = {},
): Promise<CoverLetterResult> {
  const prepared = prepare(resume, input, ui);
  const { range, floor } = STANDARD.letter;
  const name = oneLine(resume.basics.name);
  const company = prepared.job.company;
  const paragraphs = aiEnabled()
    ? polish(
        await draft(
          {
            task: "letter",
            system: LETTER_SYSTEM_PROMPT,
            user: letterMessage(prepared, likes),
            schema: LetterOutputSchema,
            paragraphs: (output) => output.paragraphs,
            range,
          },
          prepared,
        ).then((drafted) => drafted.check),
        range,
        floor,
        prepared,
      )
    : demoLetter(resume, prepared.job);
  const body = paragraphs.join("\n\n");
  return {
    letter: assembleLetter(paragraphs, name, company, prepared.languages.post),
    words: wordCount(body),
    warnings: warningsFor(body, prepared, "before you send it. Otto never guesses numbers."),
  };
}

function answerMessage(prepared: Prepared, question: string): string {
  return userMessage([
    languagesTag(prepared.languages),
    dataTag("resume", prepared.shownText),
    dataTag("job_post", postText(prepared.job)),
    dataTag("question", question),
    "Draft the answer.",
  ]);
}

export async function answerQuestion(
  resume: Resume,
  input: WritingInput,
  question: string,
  { ui }: WritingOptions = {},
): Promise<AnswerResult> {
  const asked = clip(oneLine(question), QUESTION_CHARS.max);
  if (asked.length < QUESTION_CHARS.min) {
    throw new AIError("invalid_output", "There is no question to answer");
  }
  const prepared = prepare(resume, input, ui);
  const { range, floor } = STANDARD.answer;
  const shownQuestion = prepared.redactor.redact(asked);
  const paragraphs = aiEnabled()
    ? polish(
        await draft(
          {
            task: "answer",
            system: ANSWER_SYSTEM_PROMPT,
            user: answerMessage(prepared, shownQuestion),
            schema: AnswerOutputSchema,
            paragraphs: (output) => output.answer.split(/\n\s*\n/),
            range,
          },
          prepared,
        ).then((drafted) => drafted.check),
        range,
        floor,
        prepared,
      )
    : demoAnswer(resume, prepared.job, asked);
  const answer = paragraphs.join("\n\n");
  return {
    answer,
    words: wordCount(answer),
    warnings: warningsFor(answer, prepared, "with your own words before you send it."),
  };
}
