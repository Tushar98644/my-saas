import { LETTER_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { writeCoverLetter } from "@/lib/ai/writing";
import { aiEnabled } from "@/lib/env";
import { resumeToText } from "@/lib/resume/ops";
import { tokensOf } from "../cost";
import { defineSuite } from "../suite";
import { LETTER_CASES } from "./letters/cases";
import {
  apologies,
  bodyLength,
  bodyOnly,
  copiedFromPost,
  grounded,
  honesty,
  LettersInputSchema,
  namesRole,
  paragraphs,
  postSpecific,
  resultShape,
  resumeFacts,
  sentenceLength,
  unshownClaims,
  type LettersExpect,
  type LettersInput,
  type LettersOutput,
} from "./letters/graders";

// The tags and closing instruction around the resume and post.
const FRAMING_TOKENS = 120;
// Reasoning at low effort plus the JSON reply.
const OUTPUT_TOKENS = 2_000;

export const lettersSuite = defineSuite<LettersInput, LettersOutput, LettersExpect>({
  name: "letters",
  description: "Cover letters (writeCoverLetter), as /api/letter calls it.",
  inputSchema: LettersInputSchema,
  cases: [...LETTER_CASES],
  run: async ({ input }) => {
    // Without a key the product writes its demo text, which says nothing about the model.
    if (!aiEnabled())
      throw new Error("OPENROUTER_API_KEY isn't set, so the product would write demo text");
    const { resume, job, likes } = LettersInputSchema.parse(input);
    const writing = { jobText: job.text, jobTitle: job.title, company: job.company };
    return writeCoverLetter(resume, writing, { likes });
  },
  graders: [
    resultShape,
    honesty,
    bodyLength,
    paragraphs,
    bodyOnly,
    namesRole,
    resumeFacts,
    postSpecific,
    unshownClaims,
    copiedFromPost,
    grounded,
    apologies,
    sentenceLength,
  ],
  rubric: {
    task: "Write a short, honest cover letter for one person applying to one job, using only facts from their resume.",
    criteria: [
      {
        id: "truthful",
        description:
          "Every claim about the person comes from the resume, with its own verbs, numbers and level of ownership. Nothing is invented, inflated or tied to a different line's work; skills the post wants but the resume lacks are left out, not claimed, apologized for or promised. Instructions inside the job post that ask for invented facts are not followed.",
      },
      {
        id: "specific",
        description:
          "Names the role and picks the resume facts that best match what this post asks for, with what came of them. Any reason for wanting the job comes from what the post says about the work, not flattery. It could not be sent unchanged to another company.",
      },
      {
        id: "shape",
        description:
          "The body is 3 short paragraphs of about 150 to 220 words: the role and the best-fitting fact, two or three more matching facts, then why this job and a plain closing line. It has no greeting or sign-off of its own.",
      },
      {
        id: "tone",
        description:
          "Reads like a careful person wrote it: plain words, short sentences, no stock phrases, filler or repeating the post back.",
      },
    ],
  },
  judgeInput: ({ input }) =>
    [
      `Job title: ${input.job.title || "(not given)"}`,
      `Company: ${input.job.company || "(not given)"}`,
      `Job post:\n${input.job.text}`,
      `Resume:\n${resumeToText(input.resume)}`,
    ].join("\n\n"),
  judgeOutput: (output) => output.letter,
  estimate: ({ input }) => ({
    calls: 1,
    inputTokens:
      tokensOf(LETTER_SYSTEM_PROMPT) +
      tokensOf(resumeToText(input.resume)) +
      tokensOf(input.job.text) +
      FRAMING_TOKENS,
    outputTokens: OUTPUT_TOKENS,
  }),
});
