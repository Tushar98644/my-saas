import type { Resume, TailorMeta } from "@/features/resume/lib/schema";
import {
  EMPTY_DRAFT,
  loadDraft,
  loadResult,
  peekQueuedJob,
  sameJob,
  type QueuedJob,
  type SavedResult,
  type TailorDraft,
} from "./session";

// What the Tailor step opens on. A result shows only beside its own job (showsFor), so `last` can still hold another
// job's: it waits for that job, and goes once a new run starts.
export type Opening = { queued: QueuedJob | null; draft: TailorDraft; last: SavedResult | null };

function copyDraft(meta: TailorMeta): TailorDraft {
  const link = meta.jobUrl ?? "";
  const text = meta.jobText ?? "";
  const { jobTitle: title, company, jobId } = meta;
  const posting =
    link && text
      ? {
          url: link,
          source: "page" as const,
          title,
          company,
          location: "",
          firstPostedAt: null,
          updatedAt: null,
          closesAt: null,
        }
      : null;
  return { link, title, company, text, posting, paste: !posting && text !== "", jobId };
}

export function openingFor(
  active: Resume,
  source: Resume,
  exists: (resumeId: string) => boolean,
): Opening {
  const queued = peekQueuedJob();
  const last = loadResult(source.id);
  if (queued) {
    const { link, title, company, jobId } = queued;
    return { queued, draft: { ...EMPTY_DRAFT, link, title, company, jobId }, last };
  }
  // A tailored copy opens on its own job, with its own result while that is still here.
  if (active.tailor && active.id !== source.id) {
    const own = last?.copyId === active.id ? last.job : copyDraft(active.tailor);
    return { queued, draft: own, last };
  }
  // The original is done with a job once its copy is made, so it opens clean for the next one.
  const draft = loadDraft();
  const done = last?.copyId !== undefined && exists(last.copyId) && sameJob(last.job, draft);
  return { queued, draft: done ? EMPTY_DRAFT : draft, last };
}

// A result belongs to one post: shown beside any other, it reads as that job's.
export function showsFor(shown: TailorDraft | null, draft: TailorDraft): boolean {
  if (!shown || shown.text.trim() === "") return false;
  if (shown.jobId && draft.jobId && shown.jobId !== draft.jobId) return false;
  return shown.text.trim() === draft.text.trim();
}
