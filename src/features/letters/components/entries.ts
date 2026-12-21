import type { Resume } from "@/features/resume/lib/schema";
import type { WritingKind } from "@/features/letters/lib/schema";

export type LetterEntry = {
  key: string;
  kind: WritingKind;
  text: string;
  warnings: string[];
  demo: boolean;
  company: string;
  role: string;
  jobUrl: string;
  resumeId: string | null;
  resumeTitle: string;
  createdAt: number;
  writingId: string | null;
  copyId: string | null;
  applicationId: string | null;
};

export function defaultResume(resumes: readonly Resume[]): Resume | null {
  return [...resumes].sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
}
