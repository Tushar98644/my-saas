import type { z } from "zod";
import type { CreateWritingSchema, UpdateWritingSchema } from "./validation";
import { COVER_LETTER_CHARS } from "@/features/resume/lib/schema";

// Cover letters are the one kind kept; the column stays so a new kind needs no migration.
export const WRITING_KINDS = ["letter"] as const;
export type WritingKind = (typeof WRITING_KINDS)[number];

export const WRITING_LIMITS = {
  // Past it, one more is refused and nothing is removed (owner, 2026-12-23; 1,000 before, which still bounds a read).
  perUser: 500,
  read: 1_000,
  // 200 letters at the cap stay near 3 MB, under Vercel's 4.5 MB response limit.
  listed: 200,
  letterChars: COVER_LETTER_CHARS,
  company: 200,
  role: 200,
  resumeTitle: 200,
  jobUrl: 2_048,
  warnings: 6,
  warningChars: 300,
} as const;

export type Writing = {
  id: string;
  kind: WritingKind;
  resumeId: string | null;
  resumeTitle: string;
  company: string;
  role: string;
  jobUrl: string;
  text: string;
  warnings: string[];
  demo: boolean;
  applicationId: string | null;
  createdAt: number;
  updatedAt: number;
};

export type CreateWritingBody = z.input<typeof CreateWritingSchema>;
export type CreateWritingInput = z.output<typeof CreateWritingSchema>;
export type UpdateWritingBody = z.input<typeof UpdateWritingSchema>;
export type UpdateWritingInput = z.output<typeof UpdateWritingSchema>;

// The newest `listed`, or those older than the one asked from; `total` counts from the first of them on.
export type WritingsResponse = { ok: true; writings: Writing[]; total: number };
export type WritingResponse = { ok: true; writing: Writing };
