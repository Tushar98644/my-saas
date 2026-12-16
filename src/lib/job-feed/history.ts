import { inArray, lt, sql } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobHistory, listings } from "@/db/schema";
import { DAY_MS } from "@/lib/time";
import { fromMinutes, listingIdOf, publicJobId, toMinutes } from "./codes";
import type { JobHistory } from "./types";

// A new post of the same job (company, role and place) counts once it comes 7+ days after the last
// new one, so a board's daily new ids or a feed's copy of a board's job never count as reposts.
export const REPOST_GAP_MS = 7 * DAY_MS;
// A job open this long says so on its card, even with one post.
export const LONG_OPEN_MS = 60 * DAY_MS;
// Keys with no new post for this long are dropped by the daily tidy.
export const HISTORY_KEPT_MS = 400 * DAY_MS;
const MAX_POSTS = 32_767;

export type NewPost = { dedupe: number; listing: number; posted: number; seen: number };

// Called with the jobs a save just added (store.ts saveJobs), inside its transaction.
export async function noteNewPosts(tx: Db | Tx, posts: readonly NewPost[]): Promise<void> {
  const byKey = new Map<number, NewPost>();
  for (const post of posts) byKey.set(post.dedupe, post);
  const rows = [...byKey.values()].map((post) => ({
    dedupe: post.dedupe,
    listing: post.listing,
    first: post.posted > 0 ? Math.min(post.posted, post.seen) : post.seen,
    last: post.seen,
    posts: 1,
  }));
  const gap = toMinutes(REPOST_GAP_MS);
  const isNew = sql`excluded.listing <> ${jobHistory.listing}`;
  for (let at = 0; at < rows.length; at += 500) {
    await tx
      .insert(jobHistory)
      .values(rows.slice(at, at + 500))
      .onConflictDoUpdate({
        target: jobHistory.dedupe,
        set: {
          posts: sql`case when ${isNew} and excluded.last - ${jobHistory.last} >= ${gap} then least(${jobHistory.posts} + 1, ${MAX_POSTS}) else ${jobHistory.posts} end`,
          last: sql`case when ${isNew} then excluded.last else ${jobHistory.last} end`,
          listing: sql`excluded.listing`,
          first: sql`least(${jobHistory.first}, excluded.first)`,
        },
      });
  }
}

// What a card says about a job's past: reposts, or a long time open. Null when there's nothing to say.
export function historyNote(posts: number, firstAt: number, now: number): JobHistory | null {
  if (posts >= 2) return { posts, firstAt };
  if (now - firstAt >= LONG_OPEN_MS) return { posts: 1, firstAt };
  return null;
}

// The history of the jobs on a page, by their public ids.
export async function historyFor(
  db: Db,
  jobIds: readonly string[],
  now: number,
): Promise<Map<string, JobHistory>> {
  const ids = jobIds.map(listingIdOf).filter((id): id is number => id !== null);
  const out = new Map<string, JobHistory>();
  if (ids.length === 0) return out;
  const rows = await db
    .select({ id: listings.id, posts: jobHistory.posts, first: jobHistory.first })
    .from(listings)
    .innerJoin(jobHistory, sql`${jobHistory.dedupe} = ${listings.dedupe}`)
    .where(inArray(listings.id, ids));
  for (const row of rows) {
    const note = historyNote(row.posts, fromMinutes(row.first), now);
    if (note) out.set(publicJobId(row.id), note);
  }
  return out;
}

export async function pruneHistory(db: Db, now: number): Promise<number> {
  const gone = await db
    .delete(jobHistory)
    .where(lt(jobHistory.last, toMinutes(now - HISTORY_KEPT_MS)))
    .returning({ dedupe: jobHistory.dedupe });
  return gone.length;
}
