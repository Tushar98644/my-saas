import { z } from "zod";
import { clip } from "@/lib/ai/text";
import { cleanLine, normalizeJobUrl } from "@/features/applications/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import { WRITING_KINDS, WRITING_LIMITS } from "./schema";

const line = (max: number) =>
  z
    .string()
    .max(max * 4)
    .transform(cleanLine)
    .pipe(z.string().max(max));

const jobUrlField = z
  .string()
  .max(WRITING_LIMITS.jobUrl * 2)
  .transform((value) => normalizeJobUrl(value) ?? "")
  .catch("");

const cleanText = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{Cc}\n\t]/gu, "")
    .trim();

const bodyText = (max: number) =>
  z
    .string()
    .max(max * 2)
    .transform(cleanText)
    .pipe(z.string().min(1).max(max));

// Warnings only advise, so extra or overlong ones are trimmed instead of failing the save.
const warningList = z
  .array(z.string().max(WRITING_LIMITS.warningChars * 4))
  .max(WRITING_LIMITS.warnings * 4)
  .transform((items) =>
    items
      .map(cleanLine)
      .filter(Boolean)
      .slice(0, WRITING_LIMITS.warnings)
      .map((item) => clip(item, WRITING_LIMITS.warningChars)),
  );

export const CreateWritingSchema = z.object({
  kind: z.enum(WRITING_KINDS),
  resumeId: ResumeSchema.shape.id.nullable().default(null),
  resumeTitle: line(WRITING_LIMITS.resumeTitle).default(""),
  company: line(WRITING_LIMITS.company).default(""),
  role: line(WRITING_LIMITS.role).default(""),
  jobUrl: jobUrlField.default(""),
  text: bodyText(WRITING_LIMITS.letterChars),
  warnings: warningList.default([]),
  demo: z.boolean().default(false),
  applicationId: z.uuid().nullable().default(null),
});

export const UpdateWritingSchema = z.object({ text: bodyText(WRITING_LIMITS.letterChars) });

export const WritingIdSchema = z.uuid();

// "createdAt.id" of the last letter shown.
export const BeforeSchema = z
  .string()
  .regex(/^\d{1,15}\../)
  .transform((value) => ({
    createdAt: Number(value.split(".")[0]),
    id: value.slice(value.indexOf(".") + 1),
  }))
  .pipe(z.object({ createdAt: z.number(), id: WritingIdSchema }));
