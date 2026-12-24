import type { PutResumeResponse, ResumesResponse } from "@/lib/api/types";
import type { Resume, TailorMeta } from "@/features/resume/lib/schema";

export const MAX_KNOWN_RESUMES = 400;

// Browser storage holds about 5 MB; past this, tailored copies are listed until opened.
export const RESUMES_HELD = 75;

// Never in a resume's shape, so nothing can edit it, save it or take it for an empty resume.
export type OlderCopy = Pick<Resume, "id" | "title" | "updatedAt"> & {
  tailor: Pick<TailorMeta, "jobTitle" | "company" | "createdAt" | "jobUrl" | "jobId">;
  letter: boolean;
};

export type CopyRef = Pick<Resume, "id" | "title" | "updatedAt"> & {
  tailor: OlderCopy["tailor"] | null;
  letter?: boolean;
};

export type KnownResumes = Readonly<Record<string, number>>;

// more: some didn't fit in this answer, so until the rest comes the list says nothing about them.
export type ResumeList = ResumesResponse & {
  unchanged?: string[];
  older?: OlderCopy[];
  more?: boolean;
};

export type ResumeAnswer = { ok: true; resume: Resume };

export type PutResumeOptions = { base?: number; keepalive?: boolean };

export type PutResumeResult = PutResumeResponse & { stale?: boolean };
