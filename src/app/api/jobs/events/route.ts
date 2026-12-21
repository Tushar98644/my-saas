import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { z } from "zod";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { logAction, logImpressions } from "@/features/jobs/lib/feed/events";
import { ImpressionBatchSchema, MatchActionSchema } from "@/features/jobs/lib/feed/validation";
import { burstLimit } from "@/lib/limits/burst-limit";
import { rateLimit, retryAfterHeader } from "@/lib/limits/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 120;
// A batch writes a page of rows, and a prefetched page is shown a few times a minute at most.
const IMPRESSION_BATCHES_PER_MINUTE = 20;
const EventSchema = z.union([ImpressionBatchSchema, MatchActionSchema]);

const tooMany = (retryAfterMs: number) =>
  fail("rate_limited", "Too many at once. Try again in a minute.", 429, {
    ...NO_STORE,
    ...retryAfterHeader(retryAfterMs),
  });

export const POST = userRoute(
  {
    signIn: "Sign in first.",
    name: "jobs.event",
    failed: "Couldn't note that. It doesn't change anything else.",
  },
  async (user, req: Request) => {
    const limit = burstLimit(`jobs-events:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed) return tooMany(limit.retryAfterMs);
    const data = await bodyOf(req, EventSchema, "That didn't look right.");
    const db = await getDb();
    const now = Date.now();
    if (data.kind === "impressions") {
      const batches = await rateLimit(
        `jobs-impressions:user:${user.id}`,
        IMPRESSION_BATCHES_PER_MINUTE,
        60_000,
      );
      if (!batches.allowed) return tooMany(batches.retryAfterMs);
      const { requestId, variant, resumeHash, jobs } = data;
      await logImpressions(db, { userId: user.id, requestId, variant, resumeHash, now }, jobs);
    } else {
      await logAction(db, user.id, data, now);
    }
    return ok({}, { headers: NO_STORE });
  },
);
