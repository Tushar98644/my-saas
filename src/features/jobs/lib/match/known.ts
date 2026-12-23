import { desc, eq, and, inArray, sql } from "drizzle-orm";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import type { Db } from "@/db/client";
import { matchCache, matchEvents, savedJobs, titles } from "@/db/schema";
import { part, selecting, together, type RowsOf } from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import { savedJobsPart, type SavedJobRow } from "../read/records";
import { noteTitleCodes, titleId, titleVectorKey } from "./title-vectors";

// What a ranking needs to know about an account, as parts of the statement that signs it in: the jobs it saved and
// passed, which ranked pages are kept for it, and the vectors of its titles. The ranking then reads nothing more than
// one kept page.

// Far more than anyone passes; the newest are the ones still open.
const MAX_PASSES = 5_000;

export const rankingReads = (id: AccountId) => ({
  saved: part({ jobId: savedJobs.jobId }, (row) =>
    selecting
      .select(row)
      .from(savedJobs)
      .where(eq(savedJobs.userId, id))
      .limit(SAVED_JOB_LIMITS.pro),
  ),
  passes: part(
    { jobId: matchEvents.jobId, reason: matchEvents.reason, at: matchEvents.createdAt },
    (row) =>
      selecting
        .select(row)
        .from(matchEvents)
        .where(and(eq(matchEvents.userId, id), eq(matchEvents.kind, "not_fit")))
        .orderBy(desc(matchEvents.createdAt))
        .limit(MAX_PASSES),
  ),
  kept: part({ key: matchCache.key }, (row) =>
    selecting.select(row).from(matchCache).where(eq(matchCache.userId, id)),
  ),
});

// The Saved view's own rows, with each job as it was saved.
export const savedViewReads = (id: AccountId) => ({ ...rankingReads(id), jobs: savedJobsPart(id) });

export type KnownAccount = RowsOf<ReturnType<typeof rankingReads>> & { jobs?: SavedJobRow[] };

export const readKnown = (
  db: Db,
  userId: string,
  view: "matches" | "saved",
): Promise<KnownAccount> =>
  together(db, view === "saved" ? savedViewReads(userId) : rankingReads(userId));

const TITLE_COLUMNS = { id: titles.id, code: sql<string>`encode(${titles.code}, 'base64')` };

// The titles' vectors, for the same statement; readTitleVectors finds them once noteTitles has run.
export function titleReads(asked: readonly (string | null | undefined)[]) {
  const keys = [...new Set(asked.flatMap((title) => (title ? [titleVectorKey(title)] : [])))];
  const ids = new Map(keys.filter(Boolean).map((key) => [titleId(key), key]));
  return {
    parts: {
      titles: part(TITLE_COLUMNS, (row) =>
        selecting
          .select(row)
          .from(titles)
          .where(ids.size > 0 ? inArray(titles.id, [...ids.keys()]) : sql`false`),
      ),
    },
    note: (rows: readonly { id: number; code: string | null }[]) =>
      noteTitleCodes(
        ids,
        rows.map(({ id, code }) => ({
          id,
          code: code === null ? null : Buffer.from(code, "base64"),
        })),
      ),
  };
}
