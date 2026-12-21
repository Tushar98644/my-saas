import type { SavedWriting } from "@/features/tailor/components/session";
import { normalizeJobUrl } from "@/features/applications/lib/schema";
import { newId } from "@/features/resume/lib/schema";
import type { LetterEntry } from "./entries";

export type WriteJob = {
  title: string;
  company: string;
  url: string;
  applicationId: string | null;
};

export type WriteBody = {
  kind: "letter";
  resumeId: string;
  resumeTitle: string;
  company: string;
  role: string;
  jobUrl: string;
  text: string;
  warnings: string[];
  demo: boolean;
  applicationId: string | null;
};

export function writeBody(
  letter: SavedWriting,
  job: WriteJob,
  resume: { id: string; title: string },
): WriteBody {
  return {
    kind: "letter",
    resumeId: resume.id,
    resumeTitle: resume.title,
    company: job.company.trim(),
    role: job.title.trim(),
    jobUrl: normalizeJobUrl(job.url) ?? "",
    text: letter.text,
    warnings: letter.warnings,
    demo: letter.demo,
    applicationId: job.applicationId,
  };
}

// What the list shows for a letter the server didn't keep, so it can still be read and copied.
export function unsavedEntry(body: WriteBody, now: number): LetterEntry {
  return { ...body, key: `new:${newId()}`, createdAt: now, writingId: null, copyId: null };
}
