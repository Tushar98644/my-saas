import type { BillingHistoryResponse } from "@/features/billing/lib/history-types";
import type { JobFactsResponse } from "@/features/board/lib/facts";
import type { ApplicationsResponse, JobMatchesResponse } from "@/lib/api/types";
import type { Resume } from "@/features/resume/lib/schema";
import type { KnownResumes, OlderCopy, ResumeList } from "@/features/resume/lib/sync/api-types";

// What POST /api/start answered for each read, so opening the app asks once (src/features/dashboard/components/start.ts).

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

// The second line of its answer (src/app/[lang]/dashboard/start-later.ts), each part null when the page has to ask.
// `asked`: the question answered, word for word; `shown`: counted as seen, as only the Jobs page's are.
export type LaterMatches = { asked: string; shown: boolean; answer: JobMatchesResponse };
export type LaterFacts = JobFactsResponse & { asked: { ids: string[]; companies: string[] } };
export type LaterHistory = BillingHistoryResponse;
export type StartLater = {
  matches: LaterMatches | null;
  facts: LaterFacts | null;
  history: LaterHistory | null;
};

// Each resolves to the route's own JSON answer, or null when the browser should ask the route itself.
export type ApiSeeds = Partial<Record<SeedKey, Promise<unknown>>>;

// The account's resumes, as POST /api/resumes lists them: the version of each, and in full where this browser didn't
// have that one.
export type ResumeVersions = {
  resumes: { id: string; updatedAt: number; resume?: Resume; older?: OlderCopy }[];
  deletedIds: string[];
};

// The page of applications after the first, for accounts past one page, with the cursor it answers.
export type NextApplications = { cursor: string; page: ApplicationsResponse };

export const SEED_TTL_MS = 15_000;
// A seed still on its way after this is given up on, and the read goes to the network. Longer than POST /api/start takes
// to be asked twice (dashboard/components/ask-start.ts), so a slow answer never becomes a call for each list.
export const SEED_WAIT_MS = 14_000;

type Planted = { value: Promise<unknown>; until: number };

const planted = new Map<SeedKey, Planted>();
let closed = false;

// Once for each start (`again`: a later one), and never after a write: an answer from before it could be out of date.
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

// The layout's answer for this read, used once; null means ask the network.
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

// What POST /api/resumes would answer; null when a resume the browser needs isn't here.
export function listFromVersions(versions: ResumeVersions, known: KnownResumes): ResumeList | null {
  const resumes: Resume[] = [];
  const unchanged: string[] = [];
  const older: OlderCopy[] = [];
  for (const { id, updatedAt, resume, older: copy } of versions.resumes) {
    if (known[id] === updatedAt) unchanged.push(id);
    else if (resume) resumes.push(resume);
    // Held here in another version, it is needed whole.
    else if (copy && known[id] === undefined) older.push(copy);
    else return null;
  }
  return { ok: true, resumes, deletedIds: versions.deletedIds, unchanged, older, more: false };
}
