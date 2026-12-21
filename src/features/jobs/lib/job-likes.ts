import { z } from "zod";
import { JOB_LIKE_KINDS, JobLikeSchema, type JobLike } from "@/lib/api/types";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";

// What the person liked on each job's card (match-deck.tsx), by the job's link, kept in this browser so
// the cover letter for that job can start from it (use-writing.ts).
export const JOB_LIKES_KEY = "otto-job-likes-v1";
const JOBS_KEPT = 100;

const StoredSchema = z.record(z.string(), z.array(JobLikeSchema).max(JOB_LIKE_KINDS.length));

function readAll(): Record<string, JobLike[]> {
  const parsed = StoredSchema.safeParse(readJsonItem(JOB_LIKES_KEY));
  return parsed.success ? parsed.data : {};
}

export function readLikes(link: string | undefined): JobLike[] {
  if (!link) return [];
  return readAll()[link] ?? [];
}

export function keepLikes(link: string, likes: readonly JobLike[]): void {
  const all = readAll();
  delete all[link];
  if (likes.length > 0) all[link] = [...likes];
  const links = Object.keys(all);
  for (const old of links.slice(0, Math.max(0, links.length - JOBS_KEPT))) delete all[old];
  writeJsonItem(JOB_LIKES_KEY, all);
}
