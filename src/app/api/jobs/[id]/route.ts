import { accountRoute } from "@/features/auth/lib/user-route";
import { z } from "zod";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { readFullPost, readsLive } from "@/features/jobs/lib/read/full-post";
import { cachedForDay } from "@/features/jobs/lib/companies/public-cache";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { lockJob, seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { jobById, keptJob } from "@/features/jobs/lib/read/records";
import type { JobPostResponse } from "@/features/jobs/lib/types";
import { retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS, MINUTE_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const JobIdSchema = z.uuid();
const OPENS = { key: "jobs-post:user:", max: 120, windowMs: HOUR_MS };
const MISS_KEPT_MS = 15 * MINUTE_MS;
const MAX_MISSES = 1_000;

type Post = Omit<JobPostResponse, "ok">;

// Thrown, not returned, so the day cache never keeps the empty answer of a failed board read.
class BoardMissed extends Error {
  readonly post: Post;

  constructor(post: Post) {
    super("The job's board couldn't be read.");
    this.name = "BoardMissed";
    this.post = post;
  }
}

// In memory: an unstable_cache called inside the day cache's load never reads its own entries.
const misses = new Map<string, number>();

function missedLately(id: string, now: number): boolean {
  const at = misses.get(id);
  if (at === undefined) return false;
  if (now - at < MISS_KEPT_MS) return true;
  misses.delete(id);
  return false;
}

function noteMiss(id: string, now: number): void {
  misses.delete(id);
  misses.set(id, now);
  if (misses.size <= MAX_MISSES) return;
  const oldest = misses.keys().next().value;
  if (oldest !== undefined) misses.delete(oldest);
}

// Signed in only: the feeds' terms allow their text in the app, not handing it to anyone.
const dailyPost = cachedForDay("jobs-full-post-v2", async (id: string) => {
  const job = await jobById(await getDb(), id);
  if (!job) return null;
  const { description, ...rest } = job;
  const live = readsLive(job);
  const now = Date.now();
  if (live && missedLately(id, now)) {
    throw new BoardMissed({ job: rest, text: description, posting: null });
  }
  const { text, posting } = await readFullPost({ ...rest, description });
  const post = { job: rest, text, posting };
  if (!posting && live) {
    noteMiss(id, now);
    throw new BoardMissed(post);
  }
  return post;
});

async function readPost(id: string, userId: string): Promise<Post | null> {
  try {
    const post = await dailyPost(id);
    if (post) return post;
  } catch (error) {
    if (error instanceof BoardMissed) return error.post;
    throw error;
  }
  // A closed job is gone from the board's rows: the account's saved job or application kept it.
  const kept = await keptJob(await getDb(), userId, id);
  if (!kept) return null;
  const { description, ...job } = kept;
  return { job, text: description, posting: null };
}

// Free: the job and its whole description, without its link or the read post (src/features/jobs/lib/match/paywall.ts).
function forPlan(post: Post, full: boolean): Post {
  return full ? post : { job: lockJob(post.job), text: post.text, posting: null };
}

export const GET = accountRoute(
  {
    signIn: "Sign in to tailor your resume to this job.",
    name: "jobs.read",
    failed: "Couldn't open that job. Please try again.",
    limit: () => [OPENS, dailyJobs("posts")],
    tooMany: (limit) => {
      const { retryAfterMs } = limit;
      if (retryAfterMs > HOUR_MS) return tooManyJobs(limit);
      return fail(
        "rate_limited",
        `You've opened a lot of jobs this hour. Try again in ${waitText(retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
      );
    },
  },
  async ({ user }, _req: Request, context: { params: Promise<{ id: string }> }) => {
    const id = JobIdSchema.safeParse((await context.params).id);
    const post = id.success ? await readPost(id.data, user.id) : null;
    if (!post) return fail("not_found", "That job isn't here any more.", 404, NO_STORE);
    return ok(forPlan(post, seesFullJobs(user)), { headers: NO_STORE });
  },
);
