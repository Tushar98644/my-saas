import { inArray, sql } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobHistoryPacks } from "@/db/schema";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { DAY_MS } from "@/lib/time";
import { fromMinutes, listingIdOf, publicJobId, toMinutes } from "./codes";
import { jobsByIds } from "./packs";
import type { JobHistory } from "../types";

// A new post of the same job (company, role and place) counts once it comes 7+ days after the last
// new one, so a board's daily new ids or a feed's copy of a board's job never count as reposts.
export const REPOST_GAP_MS = 7 * DAY_MS;
// A job open this long says so on its card, even with one post.
export const LONG_OPEN_MS = 60 * DAY_MS;
// Keys with no new post for this long are dropped by the daily tidy.
export const HISTORY_KEPT_MS = 400 * DAY_MS;
// At most this many keys (about 30 bytes each in job_history_packs, ~5 MB), the ones with the oldest new post going
// first: every job that ever opened leaves a key, so 600K jobs turning over 4% a day would pass 9M keys in 400 days.
// 150,000 keeps the whole database under the owner's 200 MB at 500K jobs (2026-12-18). A job whose key is gone still
// shows "Open since" from its own dates (historyFor).
// In the daily workflow's own job database (JOB_DB_DIR, docs/job-files.md) the jobs leave Supabase: 3,000,000 keys
// (about 90 MB) for the owner's 2.5 million jobs.
export const HISTORY_MAX_ROWS = process.env.JOB_DB_DIR?.trim() ? 3_000_000 : 150_000;
const MAX_POSTS = 32_767;
// Keys live in buckets by their low 12 bits (20261218130010_job_history_packs.sql), one row a bucket.
const BUCKET_MASK = 4095n;
const bucketOf = (dedupe: number) => Number(BigInt(dedupe) & BUCKET_MASK);

export type HistoryRow = {
  dedupe: number;
  listing: number;
  first: number;
  last: number;
  posts: number;
};
type Bucket = { bucket: number; rows: Map<number, HistoryRow> };

async function readBuckets(db: Db | Tx, buckets: readonly number[] | null, lock = false) {
  const query = db
    .select()
    .from(jobHistoryPacks)
    .where(buckets ? inArray(jobHistoryPacks.bucket, [...buckets]) : undefined);
  const found = await (lock ? query.for("update") : query);
  return found.map((row): Bucket => ({
    bucket: row.bucket,
    rows: new Map(
      row.keys.map((dedupe, i) => [
        dedupe,
        {
          dedupe,
          listing: row.listings[i]!,
          first: row.first[i]!,
          last: row.last[i]!,
          posts: row.posts[i]!,
        },
      ]),
    ),
  }));
}

// Writes buckets back whole, in key order, 256 a statement.
async function writeBuckets(db: Db | Tx, buckets: readonly Bucket[]): Promise<void> {
  for (let at = 0; at < buckets.length; at += 256) {
    const json = JSON.stringify(
      buckets.slice(at, at + 256).map(({ bucket, rows }) => {
        const list = [...rows.values()].sort((a, b) => a.dedupe - b.dedupe);
        return {
          b: bucket,
          k: list.map((row) => row.dedupe),
          l: list.map((row) => row.listing),
          f: list.map((row) => row.first),
          t: list.map((row) => row.last),
          p: list.map((row) => row.posts),
        };
      }),
    );
    await db.execute(sql`
      insert into ${jobHistoryPacks} (bucket, keys, listings, first, last, posts)
      select (x->>'b')::smallint,
        array(select v::bigint from jsonb_array_elements_text(x->'k') v),
        array(select v::bigint from jsonb_array_elements_text(x->'l') v),
        array(select v::int from jsonb_array_elements_text(x->'f') v),
        array(select v::int from jsonb_array_elements_text(x->'t') v),
        array(select v::smallint from jsonb_array_elements_text(x->'p') v)
      from jsonb_array_elements(${json}::jsonb) x
      on conflict (bucket) do update set keys = excluded.keys, listings = excluded.listings,
        first = excluded.first, last = excluded.last, posts = excluded.posts`);
  }
}

// Every key, for the tidy and tests.
export async function historyRows(db: Db | Tx): Promise<HistoryRow[]> {
  return (await readBuckets(db, null))
    .flatMap((bucket) => [...bucket.rows.values()])
    .sort((a, b) => a.dedupe - b.dedupe);
}

export type NewPost = { dedupe: number; listing: number; posted: number; seen: number };

// Called with the jobs a save just added (store.ts saveJobs), inside its transaction, or with every save's of one
// collector file (collect.ts applyCollected): their buckets are made if missing and locked in bucket order (boards
// saving at once wait for each other, never deadlock), then written whole. Posts apply in order, so one call ends as
// the saves one by one would. Each write leaves the bucket's old copy as dead space until a vacuum, so a merge writes
// once a file, not once a board (about 50 copies of the whole table a run, 1.1 GB of 19 MB, 2026-12-21).
export async function noteNewPosts(tx: Db | Tx, posts: readonly NewPost[]): Promise<void> {
  if (posts.length === 0) return;
  const wanted = [...new Set(posts.map((post) => bucketOf(post.dedupe)))].sort((a, b) => a - b);
  await tx.execute(sql`insert into ${jobHistoryPacks} (bucket)
    select unnest(${`{${wanted.join(",")}}`}::smallint[]) on conflict do nothing`);
  const buckets = new Map(
    (await readBuckets(tx, wanted, true)).map((bucket) => [bucket.bucket, bucket]),
  );
  const gap = toMinutes(REPOST_GAP_MS);
  for (const post of posts) {
    const rows = buckets.get(bucketOf(post.dedupe))!.rows;
    const first = post.posted > 0 ? Math.min(post.posted, post.seen) : post.seen;
    const old = rows.get(post.dedupe);
    if (!old) {
      rows.set(post.dedupe, {
        dedupe: post.dedupe,
        listing: post.listing,
        first,
        last: post.seen,
        posts: 1,
      });
      continue;
    }
    const isNew = post.listing !== old.listing;
    rows.set(post.dedupe, {
      dedupe: post.dedupe,
      listing: post.listing,
      first: Math.min(old.first, first),
      last: isNew ? post.seen : old.last,
      posts: isNew && post.seen - old.last >= gap ? Math.min(old.posts + 1, MAX_POSTS) : old.posts,
    });
  }
  await writeBuckets(tx, [...buckets.values()]);
}

// What a card says about a job's past: reposts, or a long time open. Null when there's nothing to say.
export function historyNote(posts: number, firstAt: number, now: number): JobHistory | null {
  if (posts >= 2) return { posts, firstAt };
  if (now - firstAt >= LONG_OPEN_MS) return { posts: 1, firstAt };
  return null;
}

// historyFor's rows from the packs: each job's key and times from its part, its history by key.
async function packedHistory(db: Db, ids: readonly number[]) {
  // The job files' cards carry each job's history (src/features/jobs/lib/files/export.ts).
  if (jobFilesOn())
    return (
      await (
        await import("@/features/jobs/lib/files/read")
      ).fileJobsByIds(ids, { withLinks: false })
    ).map((job) => ({ id: job.id, posts: job.history.posts, first: job.history.first }));
  const jobs = await jobsByIds(db, ids);
  if (jobs.length === 0) return [];
  const kept = new Map<number, HistoryRow>();
  for (const bucket of await readBuckets(db, [...new Set(jobs.map((job) => bucketOf(job.dedupe)))]))
    for (const [dedupe, row] of bucket.rows) kept.set(dedupe, row);
  return jobs.map((job) => {
    const row = kept.get(job.dedupe);
    return {
      id: job.id,
      posts: row?.posts ?? 1,
      first: row?.first ?? (job.posted > 0 ? Math.min(job.posted, job.seen) : job.seen),
    };
  });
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
  // A key dropped by the row cap still has its job's own first sighting, as noteNewPosts would have kept it.
  const rows = await packedHistory(db, ids);
  for (const row of rows) {
    const note = historyNote(Number(row.posts), fromMinutes(Number(row.first)), now);
    if (note) out.set(publicJobId(row.id), note);
  }
  return out;
}

// Once a day: one read of every bucket (about 5 MB), keys past HISTORY_KEPT_MS and then the oldest past the cap
// dropped, and the buckets that lost keys written back.
export async function pruneHistory(
  db: Db,
  now: number,
  maxRows: number = HISTORY_MAX_ROWS,
): Promise<number> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = '120s'`);
    const buckets = await readBuckets(tx, null, true);
    const cutoff = toMinutes(now - HISTORY_KEPT_MS);
    const all = buckets.flatMap((bucket) => [...bucket.rows.values()]);
    const kept = all.filter((row) => row.last >= cutoff);
    const drop = new Set(all.filter((row) => row.last < cutoff).map((row) => row.dedupe));
    if (kept.length > maxRows)
      for (const row of kept
        .sort((a, b) => a.last - b.last || a.dedupe - b.dedupe)
        .slice(0, kept.length - maxRows))
        drop.add(row.dedupe);
    if (drop.size === 0) return 0;
    const byBucket = new Map(buckets.map((bucket) => [bucket.bucket, bucket]));
    const changed = new Map<number, Bucket>();
    for (const dedupe of drop) {
      const bucket = byBucket.get(bucketOf(dedupe))!;
      bucket.rows.delete(dedupe);
      changed.set(bucket.bucket, bucket);
    }
    await writeBuckets(tx, [...changed.values()]);
    return drop.size;
  });
}
