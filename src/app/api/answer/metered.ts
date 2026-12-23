import { answerQuestion } from "@/lib/ai/writing";
import { AnswerRequestSchema } from "@/lib/api/types";
import type { MeteredRoute } from "../fix/metered";

// Otto for Chrome's answer flow (/api/extension/answer): its plan rule, allowance and limits.
export const ANSWER_ROUTE = {
  feature: "answer",
  schema: AnswerRequestSchema,
  copy: {
    signIn: "Sign in to let Otto draft an answer.",
    invalid:
      "Otto couldn't read that. Check the question is 8 to 500 characters and the job post is the full post.",
    refused: "Otto can't answer that question. Try rewording it.",
    tooLong: "That job post or resume is too long for Otto. Try a shorter job post.",
  },
  run: async ({ resume, job, question }, _user, { ui }) =>
    answerQuestion(
      resume,
      { jobText: job.text, jobTitle: job.title, company: job.company },
      question,
      { ui },
    ),
} satisfies MeteredRoute<typeof AnswerRequestSchema, Awaited<ReturnType<typeof answerQuestion>>>;
