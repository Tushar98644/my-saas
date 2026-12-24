import { normalizeJobUrl } from "@/features/applications/lib/schema";
import { copyJobId } from "@/features/applications/lib/thread";
import type { Resume } from "@/features/resume/lib/schema";

export type CopyJobLink = {
  url: string;
  jobId: string | null;
  company: string;
  title: string;
};

export function jobLinkFor(resume: Resume): CopyJobLink | null {
  const tailor = resume.tailor;
  if (!tailor?.jobUrl) return null;
  const url = normalizeJobUrl(tailor.jobUrl);
  if (!url) return null;
  return { url, jobId: copyJobId(resume), company: tailor.company, title: tailor.jobTitle };
}
