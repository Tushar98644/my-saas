import { getDb } from "@/db/client";
import { ipBucket } from "@/lib/api/limits";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import {
  comparePost,
  PostCheckRequestSchema,
  readingOf,
  readPost,
  similarPool,
} from "@/features/jobs/lib/facts/post-check";
import {
  POST_CHECK_LIMITS,
  type JobPostCheckResponse,
} from "@/features/jobs/lib/facts/post-check-types";
import { cachedForDay } from "@/features/jobs/lib/companies/public-cache";
import type { Level, RoleFamily } from "@/features/jobs/lib/types";
import { clientIp, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";

// The same for everyone, so one read a day serves every check of a role family and level.
const dailyPool = cachedForDay(
  "job-post-checker-pool-v1",
  async (family: RoleFamily, level: Level) => similarPool(await getDb(), family, level, Date.now()),
);

// The key holds the IP address, so only the error is logged, and a broken limiter never blocks a check.
async function checkAllowed(req: Request): Promise<{ allowed: boolean; retryAfterMs: number }> {
  try {
    const bucket = ipBucket(clientIp(req));
    return await rateLimit(
      `job-post-checker:ip:${bucket}`,
      POST_CHECK_LIMITS.checksPerHour,
      HOUR_MS,
    );
  } catch (error) {
    log.warn("job_post_checker.rate_limit_unavailable", {}, error);
    return { allowed: true, retryAfterMs: 0 };
  }
}

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  const limit = await checkAllowed(req);
  if (!limit.allowed) {
    log.info("job_post_checker.rate_limited", {});
    return fail(
      "rate_limited",
      `That's a lot at once. Try again in ${waitText(limit.retryAfterMs)}.`,
      429,
      retryAfterHeader(limit.retryAfterMs),
    );
  }
  try {
    const body = await readJson(req, PostCheckRequestSchema);
    if (!body.ok) return fail("bad_request", "That request isn't valid.", 400);
    // The post is read here and dropped: nothing of it is logged or kept.
    const read = readPost(body.data.title, body.data.post);
    const family = body.data.family ?? read.family;
    const level = body.data.level ?? read.level;
    const check = family ? comparePost(read, family, level, await dailyPool(family, level)) : null;
    log.info("job_post_checker.checked", {
      family,
      level,
      picked: Boolean(body.data.family || body.data.level),
      enough: check?.similar != null,
    });
    const response: Omit<JobPostCheckResponse, "ok"> = { read: readingOf(read), check };
    return ok(response, { headers: NO_STORE });
  } catch (error) {
    log.error("job_post_checker.failed", error);
    return fail("server_error", "Something went wrong. Please try again.", 500);
  }
});
