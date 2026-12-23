import type { PutResumeResponse, ResumesResponse } from "@/lib/api/types";
import type { Resume, TailorMeta } from "@/features/resume/lib/schema";

// The browser's { id: updatedAt } of the account's resumes; only ones that differ come back whole.
export const MAX_KNOWN_RESUMES = 400;

// How many of an account's resumes a browser keeps whole, the newest first: its storage holds about 5 MB. Past them a
// tailored copy is only listed (OlderCopy) until it is opened; a resume that isn't a copy always comes whole.
export const RESUMES_HELD = 75;

// A tailored copy this browser doesn't hold. Kept apart from the resumes and never in their shape, so nothing can edit
// it, save it or take it for an empty resume.
export type OlderCopy = Pick<Resume, "id" | "title" | "updatedAt"> & {
  tailor: Pick<TailorMeta, "jobTitle" | "company" | "createdAt" | "jobUrl" | "jobId">;
  // It holds a cover letter.
  letter: boolean;
};

// A resume or an older copy, for what only names a copy or matches it to its job.
export type CopyRef = Pick<Resume, "id" | "title" | "updatedAt"> & {
  tailor: OlderCopy["tailor"] | null;
  letter?: boolean;
};

export type KnownResumes = Readonly<Record<string, number>>;

// unchanged: ids whose copy in the account is the version the browser sent.
// older: copies past RESUMES_HELD that the browser didn't name. more: some didn't fit in this answer; ask again with
// what came, and until then the list says nothing about them.
export type ResumeList = ResumesResponse & {
  unchanged?: string[];
  older?: OlderCopy[];
  more?: boolean;
};

export type ResumeAnswer = { ok: true; resume: Resume };

// base: the account's version this edit was made on; keepalive: sent as the page closes.
export type PutResumeOptions = { base?: number; keepalive?: boolean };

// stale: the account holds a copy this edit wasn't made on, so nothing was written.
export type PutResumeResult = PutResumeResponse & { stale?: boolean };
