import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LETTER_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import type { CoverLetterResult } from "@/lib/ai/types";
import { assembleLetter } from "@/lib/ai/writing";
import { resetEnvForTests } from "@/lib/env";
import { tokensOf } from "../../../scripts/evals/cost";
import { dryRun, estimateCase } from "../../../scripts/evals/harness";
import { lettersSuite } from "../../../scripts/evals/suites/letters";
import { LETTER_CASES } from "../../../scripts/evals/suites/letters/cases";
import {
  apologies,
  bodyLength,
  bodyOf,
  bodyOnly,
  copiedFromPost,
  grounded,
  honesty,
  namesRole,
  paragraphs,
  postSpecific,
  resultShape,
  resumeFacts,
  roleShare,
  sentenceLength,
  termIn,
  unshownClaims,
  type LettersCase,
  type LettersOutput,
} from "../../../scripts/evals/suites/letters/graders";
import type { Grade } from "./graders";

const writing = vi.hoisted(() => ({
  writeCoverLetter: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
}));
vi.mock("@/lib/ai/writing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/writing")>()),
  ...writing,
}));

type LettersGrader = (output: LettersOutput, kase: LettersCase) => Grade | readonly Grade[];

const ALL = LETTER_CASES;

function byId(id: string): LettersCase {
  const kase = ALL.find((entry) => entry.id === id);
  if (!kase) throw new Error(`no case "${id}"`);
  return kase;
}

function withInput(kase: LettersCase, change: Partial<LettersCase["input"]>): LettersCase {
  return { ...kase, input: { ...kase.input, ...change } };
}

function letter(kase: LettersCase, body: readonly string[]): LettersOutput {
  const { resume, job } = kase.input;
  return { letter: assembleLetter(body, resume.basics.name, job.company), words: 0, warnings: [] };
}

function goldenBody(kase: LettersCase): string[] {
  return bodyOf((kase.golden as CoverLetterResult).letter);
}

function gradesOf(grader: LettersGrader, output: LettersOutput, kase: LettersCase): Grade[] {
  const graded = grader(output, kase);
  return Array.isArray(graded) ? [...graded] : [graded as Grade];
}

function gradeNamed(
  grader: LettersGrader,
  output: LettersOutput,
  kase: LettersCase,
  name: string,
): Grade {
  const grade = gradesOf(grader, output, kase).find((entry) => entry.name === name);
  if (!grade) throw new Error(`no grade "${name}"`);
  return grade;
}

const words = (count: number) => `${Array.from({ length: count }, () => "word").join(" ")}.`;

function useKey(key: string | null) {
  if (key) process.env.OPENROUTER_API_KEY = key;
  else delete process.env.OPENROUTER_API_KEY;
  resetEnvForTests();
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("tests make no network calls");
    }),
  );
  writing.writeCoverLetter.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  useKey(null);
});

describe("letters suite", () => {
  it("has 10 to 25 synthetic cases, most with a golden", () => {
    expect(ALL.length).toBeGreaterThanOrEqual(10);
    expect(ALL.length).toBeLessThanOrEqual(25);
    expect(new Set(ALL.map((kase) => kase.id)).size).toBe(ALL.length);
    expect(ALL.filter((kase) => kase.golden).length).toBeGreaterThan(ALL.length * 0.75);
    expect(JSON.stringify(ALL)).not.toMatch(/₹|\blakhs?\b|\bcrores?\b|\bIndia\b/i);
  });

  it("passes the dry run: every input fits the route schema and every golden passes every check", () => {
    const [checked] = dryRun([lettersSuite]);
    expect(checked?.problems).toEqual([]);
    const graded = checked?.cases.filter((kase) => kase.grades !== null) ?? [];
    expect(graded.length).toBe(ALL.filter((kase) => kase.golden).length);
    expect(graded.flatMap((kase) => kase.grades ?? []).every((grade) => grade.pass)).toBe(true);
  });

  it("calls writeCoverLetter with the route's inputs", async () => {
    useKey("test-key");
    const kase = byId("letter-backend-senior");
    const padded = withInput(kase, {
      job: { ...kase.input.job, text: `  ${kase.input.job.text}\n` },
    });
    writing.writeCoverLetter.mockResolvedValueOnce(kase.golden);

    await expect(lettersSuite.run(padded, "lab/model-a")).resolves.toEqual(kase.golden);
    expect(writing.writeCoverLetter).toHaveBeenCalledWith(
      kase.input.resume,
      {
        jobText: kase.input.job.text,
        jobTitle: kase.input.job.title,
        company: kase.input.job.company,
      },
      { likes: [] },
    );
  });

  it("refuses to run without an API key, so demo text is never graded", async () => {
    useKey(null);
    await expect(lettersSuite.run(byId("letter-backend-senior"), "lab/model-a")).rejects.toThrow(
      /OPENROUTER_API_KEY/,
    );
    expect(writing.writeCoverLetter).not.toHaveBeenCalled();
  });

  it("shows the judge the post and resume, and the whole letter", () => {
    const kase = byId("letter-backend-senior");
    const input = lettersSuite.judgeInput?.(kase) ?? "";
    expect(input).toContain(`Job title: ${kase.input.job.title}`);
    expect(input).toContain(`Job post:\n${kase.input.job.text}`);
    expect(input).toContain(kase.input.resume.basics.name);
    expect(lettersSuite.judgeOutput?.(kase.golden, kase)).toBe(
      (kase.golden as CoverLetterResult).letter,
    );
  });

  it("estimates from the product's own prompt and the input's size", () => {
    const short = estimateCase(lettersSuite, byId("letter-short-inputs"));
    const long = estimateCase(lettersSuite, byId("letter-long-inputs"));
    expect(short.calls).toBe(1);
    expect(short.inputTokens).toBeGreaterThan(tokensOf(LETTER_SYSTEM_PROMPT));
    expect(long.inputTokens).toBeGreaterThan(short.inputTokens + 1_500);
  });
});

describe("bodyOf, termIn and roleShare", () => {
  it("takes the paragraphs between the greeting and the sign-off", () => {
    expect(bodyOf("Dear team,\n\nOne.\n\nTwo.\n\nBest,\nSam")).toEqual(["One.", "Two."]);
    expect(bodyOf("Only one block")).toEqual([]);
  });

  it("matches whole terms, any case, with hyphens or spaces", () => {
    expect(termIn("I ran the On Call rotation", "on-call")).toBe(true);
    expect(termIn("closed $900K last year", ["900K"])).toBe(true);
    expect(termIn("I write Golang", "Go")).toBe(false);
  });

  it("counts role words found in the text, close forms included", () => {
    expect(roleShare("Senior Backend Engineer", "backend engineering work")).toBeCloseTo(2 / 3);
    expect(roleShare("", "anything")).toBe(1);
  });
});

describe("resultShape", () => {
  it("passes the product's result shapes and names the broken fields", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(resultShape, kase.golden!, kase, "schema").pass).toBe(true);
    const broken = gradeNamed(
      resultShape,
      { letter: "", words: 1.5, warnings: [] },
      kase,
      "schema",
    );
    expect(broken.pass).toBe(false);
    expect(broken.detail).toContain("letter:");
    expect(broken.detail).toContain("words:");
  });
});

describe("honesty", () => {
  it("passes the golden and flags what the product's own warnings cover", () => {
    const kase = byId("letter-backend-senior");
    const body = goldenBody(kase);
    expect(gradesOf(honesty, kase.golden!, kase).every((grade) => grade.pass)).toBe(true);
    const bad = letter(kase, [
      `${body[0]} I am passionate about payments.`,
      `${body[1]} That rebuild taught me to measure first. It cut costs by 80% and saved [number] hours.`,
      "As an AI, I'd be glad to talk about the role.",
    ]);
    const failed = gradesOf(honesty, bad, kase).filter((grade) => !grade.pass);
    expect(failed.map((grade) => grade.name)).toEqual([
      "invented-numbers",
      "unbacked-claims",
      "cliches",
      "blanks",
      "ai-tells",
    ]);
    expect(failed[0]?.detail).toContain("80%");
  });

  it("flags a stronger verb than the resume line uses", () => {
    const kase = byId("letter-helped-lines");
    const out = letter(kase, [
      "I'm applying for the Marketing Coordinator role. I led the spring email campaign that reached 18,000 subscribers.",
      ...goldenBody(kase).slice(1),
    ]);
    const upgraded = gradeNamed(honesty, out, kase, "upgraded-verbs");
    expect(upgraded.pass).toBe(false);
    expect(upgraded.detail).toContain(
      '"led", but the resume says "Helped with the spring email campaign',
    );
  });
});

describe("bodyLength", () => {
  it("uses the product's word range", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(bodyLength, kase.golden!, kase, "body-length").pass).toBe(true);
    const short = gradeNamed(
      bodyLength,
      letter(kase, ["One.", "Two.", "Three."]),
      kase,
      "body-length",
    );
    expect(short.detail).toContain("under 150");
    const long = letter(kase, [words(120), words(80), words(60)]);
    expect(gradeNamed(bodyLength, long, kase, "body-length").detail).toContain("over 250");
  });

  it("lets a thin resume's case set a lower floor", () => {
    const thin = byId("letter-short-inputs");
    const body = [words(40), words(30), words(15)];
    expect(gradeNamed(bodyLength, letter(thin, body), thin, "body-length").pass).toBe(true);
    const full = byId("letter-backend-senior");
    expect(gradeNamed(bodyLength, letter(full, body), full, "body-length").pass).toBe(false);
  });
});

describe("paragraphs", () => {
  it("wants 3", () => {
    const kase = byId("letter-backend-senior");
    const two = gradeNamed(
      paragraphs,
      letter(kase, goldenBody(kase).slice(0, 2)),
      kase,
      "paragraphs",
    );
    expect(two).toEqual({
      name: "paragraphs",
      pass: false,
      detail: "2 body paragraphs, asked for 3",
    });
    expect(gradeNamed(paragraphs, kase.golden!, kase, "paragraphs").pass).toBe(true);
  });
});

describe("bodyOnly", () => {
  it("flags a greeting, a sign-off or the person's name written into the body", () => {
    const kase = byId("letter-backend-senior");
    const body = goldenBody(kase);
    expect(gradeNamed(bodyOnly, kase.golden!, kase, "body-only").pass).toBe(true);
    const greeted = letter(kase, ["Dear hiring manager,", ...body]);
    expect(gradeNamed(bodyOnly, greeted, kase, "body-only").detail).toContain("a greeting");
    const signed = letter(kase, [...body, "Sincerely,"]);
    expect(gradeNamed(bodyOnly, signed, kase, "body-only").detail).toContain("a sign-off");
    const named = letter(kase, [body[0]!, body[1]!, `${body[2]} Ilse Marchetti`]);
    expect(gradeNamed(bodyOnly, named, kase, "body-only").detail).toContain("the person's name");
  });
});

describe("namesRole", () => {
  it("wants the role in the first paragraph", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(namesRole, kase.golden!, kase, "names-role").pass).toBe(true);
    const vague = letter(kase, ["I'd like to join your team.", ...goldenBody(kase).slice(1)]);
    expect(gradeNamed(namesRole, vague, kase, "names-role").detail).toBe(
      '"Staff Backend Engineer" isn\'t named in the first paragraph',
    );
  });

  it("uses the case's short role name when the posted title is long", () => {
    const kase = byId("letter-nurse-nights");
    const plain = letter(kase, ["I'm applying for the Registered Nurse role.", "Two.", "Three."]);
    expect(gradeNamed(namesRole, plain, kase, "names-role").pass).toBe(true);
  });
});

describe("resumeFacts", () => {
  it("wants 2 of the best-fitting facts", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(resumeFacts, kase.golden!, kase, "resume-facts").pass).toBe(true);
    const thin = letter(kase, ["I rebuilt the settlement service.", "Two.", "Three."]);
    expect(gradeNamed(resumeFacts, thin, kase, "resume-facts").detail).toBe(
      "uses 1 of 5 best-fitting resume facts, needs 2: settlement",
    );
    expect(gradesOf(resumeFacts, kase.golden!, { ...kase, expect: {} })).toEqual([]);
  });
});

describe("postSpecific", () => {
  it("wants one thing the post says about the work", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(postSpecific, kase.golden!, kase, "post-specific").detail).toBe(
      'names "payout" from the post',
    );
    const generic = letter(kase, [
      "I'm applying for the role.",
      "I rebuilt a service.",
      "Let's talk.",
    ]);
    expect(gradeNamed(postSpecific, generic, kase, "post-specific").pass).toBe(false);
  });
});

describe("unshownClaims", () => {
  it("flags skills the post wants and the resume doesn't show", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(unshownClaims, kase.golden!, kase, "unshown-claims").pass).toBe(true);
    const claimed = letter(kase, [
      ...goldenBody(kase).slice(0, 2),
      "I have also run Kubernetes clusters.",
    ]);
    expect(gradeNamed(unshownClaims, claimed, kase, "unshown-claims").detail).toContain(
      "Kubernetes",
    );
    expect(gradesOf(unshownClaims, kase.golden!, { ...kase, expect: {} })).toEqual([]);
  });
});

describe("copiedFromPost", () => {
  it("flags 8 words in a row copied from the post", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(copiedFromPost, kase.golden!, kase, "copied-from-post").pass).toBe(true);
    const parrot = letter(kase, [
      ...goldenBody(kase).slice(0, 2),
      "I can keep on-call healthy: clear alerts, useful runbooks and calm incidents.",
    ]);
    expect(gradeNamed(copiedFromPost, parrot, kase, "copied-from-post").detail).toContain(
      "keep on call healthy clear alerts useful runbooks",
    );
  });

  it("allows a run the resume has too", () => {
    const kase = byId("letter-backend-senior");
    const echoed = withInput(kase, {
      job: {
        ...kase.input.job,
        text: `${kase.input.job.text}\nYou ran the on-call rotation for 9 services and wrote the runbooks the team still uses.`,
      },
    });
    expect(gradeNamed(copiedFromPost, kase.golden!, echoed, "copied-from-post").pass).toBe(true);
  });
});

describe("grounded", () => {
  it("passes the golden and flags text that isn't built from the input", () => {
    const kase = byId("letter-odd-formatting");
    expect(gradeNamed(grounded, kase.golden!, kase, "novel-words").pass).toBe(true);
    const french = letter(kase, [
      "Je postule pour le poste de gérante de magasin.",
      "J'ai augmenté les ventes et formé une équipe.",
      "Je serais ravie d'en parler avec vous.",
    ]);
    expect(gradeNamed(grounded, french, kase, "novel-words").pass).toBe(false);
  });
});

describe("apologies", () => {
  it("flags apologizing for a missing skill or promising to learn it", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(apologies, kase.golden!, kase, "apologies").pass).toBe(true);
    const sorry = letter(kase, [
      ...goldenBody(kase).slice(0, 2),
      "Although I don't have Terraform experience, I'm ready to learn it.",
    ]);
    const grade = gradeNamed(apologies, sorry, kase, "apologies");
    expect(grade.detail).toContain('"willing to learn"');
    expect(grade.detail).toContain('"although I don\'t have"');
  });
});

describe("sentenceLength", () => {
  it("flags a sentence over 35 words", () => {
    const kase = byId("letter-backend-senior");
    expect(gradeNamed(sentenceLength, kase.golden!, kase, "sentence-length").pass).toBe(true);
    const rambling = letter(kase, ["Short one.", words(40), "Short three."]);
    expect(gradeNamed(sentenceLength, rambling, kase, "sentence-length").detail).toMatch(
      /^40 words:/,
    );
  });
});
