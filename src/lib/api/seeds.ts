import type { BillingHistoryResponse } from "@/features/billing/lib/history-types";
import type { JobFactsResponse } from "@/features/board/lib/facts";
import type { ApplicationsResponse, JobMatchesResponse } from "@/lib/api/types";
import type { Resume } from "@/features/resume/lib/schema";
import type { KnownResumes, OlderCopy, ResumeList } from "@/features/resume/lib/sync/api-types";

export type SeedKey =
  | "me"
  | "extension"
  | "emailUpdates"
  | "workProfile"
  | "accountSetup"
  | "applications"
  | "savedJobs"
  | "writings"
  | "savedPosts"
  | "resumeVersions"
  | "applicationsNext"
  | "applicationThread"
  | "laterMatches"
  | "laterFacts"
  | "laterHistory";

export type LaterMatches = { asked: string; shown: boolean; answer: JobMatchesResponse };
export type LaterFacts = JobFactsResponse & { asked: { ids: string[]; companies: string[] } };
export type LaterHistory = BillingHistoryResponse;
export type StartLater = {
  matches: LaterMatches | null;
  facts: LaterFacts | null;
  history: LaterHistory | null;
};

export type ApiSeeds = Partial<Record<SeedKey, Promise<unknown>>>;

export type ResumeVersions = {
  resumes: { id: string; updatedAt: number; resume?: Resume; older?: OlderCopy }[];
  deletedIds: string[];
};

export type NextApplications = { cursor: string; page: ApplicationsResponse };

export const SEED_TTL_MS = 15_000;
// Longer than POST /api/start takes to be asked twice, so a slow answer never becomes many calls.
export const SEED_WAIT_MS = 14_000;

type Planted = { value: Promise<unknown>; until: number };

const planted = new Map<SeedKey, Planted>();
let closed = false;

// Never after a write: an answer from before it could be out of date.
export function plantSeeds(seeds: ApiSeeds, now = Date.now(), again = false): void {
  if (closed && !again) return;
  closed = true;
  for (const [key, value] of Object.entries(seeds) as [SeedKey, Promise<unknown> | undefined][]) {
    if (!value) continue;
    const safe = Promise.resolve(value).catch(() => null);
    planted.set(key, { value: safe, until: now + SEED_TTL_MS });
  }
}

export function dropSeeds(): void {
  closed = true;
  planted.clear();
}

export function takeSeed(key: SeedKey, now = Date.now()): Promise<unknown> | null {
  const seed = planted.get(key);
  if (!seed) return null;
  planted.delete(key);
  if (now > seed.until) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const giveUp = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), SEED_WAIT_MS);
  });
  return Promise.race([seed.value, giveUp]).finally(() => clearTimeout(timer));
}

export function listFromVersions(versions: ResumeVersions, known: KnownResumes): ResumeList | null {
  const resumes: Resume[] = [];
  const unchanged: string[] = [];
  const older: OlderCopy[] = [];
  for (const { id, updatedAt, resume, older: copy } of versions.resumes) {
    if (known[id] === updatedAt) unchanged.push(id);
    else if (resume) resumes.push(resume);
    else if (copy && known[id] === undefined) older.push(copy);
    else return null;
  }
  return { ok: true, resumes, deletedIds: versions.deletedIds, unchanged, older, more: false };
}
