import { z } from "zod";
import type { Usage, UsagePeriod } from "@/config/plans";

// Shared by the Ask Otto route and the dashboard panel, so neither pulls in the other's code.
export const ASK_LINKS = ["jobs", "applications", "resumes", "studio"] as const;
export type AskLink = (typeof ASK_LINKS)[number];

export const ASK_TEXT = { questionMin: 2, questionMax: 500, answerMax: 1_200 } as const;

export const AskRequestSchema = z.object({
  question: z.string().trim().min(ASK_TEXT.questionMin).max(ASK_TEXT.questionMax),
});
export type AskRequestBody = z.input<typeof AskRequestSchema>;

export type AskAnswer = { answer: string; links: AskLink[] };
export type AskAllowance = Usage & { period: UsagePeriod | null };
export type AskResponse = { ok: true } & AskAnswer & { usage: AskAllowance };
