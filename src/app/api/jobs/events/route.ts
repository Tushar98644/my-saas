import { accountRoute, bodyOf, type NoParts } from "@/features/auth/lib/user-route";
import { z } from "zod";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { logAction, logImpressions } from "@/features/jobs/lib/store/events";
import { ImpressionBatchSchema, MatchActionSchema } from "@/features/jobs/lib/read/validation";
import { burstLimit } from "@/lib/limits/burst-limit";
import { retryAfterHeader } from "@/lib/limits/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 120;
// A batch writes a page of rows, and a prefetched page is shown a few times a minute at most.
const IMPRESSION_BATCHES = { key: "jobs-impressions:user:", max: 20, windowMs: 60_000 };
const EventSchema = z.union([ImpressionBatchSchema, MatchActionSchema]);

const tooMany = (retryAfterMs: number) =>
  fail("rate_limited", "Too many at once. Try again in a minute.", 429, {
    ...NO_STORE,
    ...retryAfterHeader(retryAfterMs),
  });

const eventOf = (req: Request) => bodyOf(req, EventSchema, "That didn't look right.");

export const POST = accountRoute<NoParts, [Request]>(
  {
    signIn: "Sign in first.",
    name: "jobs.event",
    failed: "Couldn't note that. It doesn't change anything else.",
    limit: async (req) => ((await eventOf(req)).kind === "impressions" ? IMPRESSION_BATCHES : null),
    tooMany: ({ retryAfterMs }) => tooMany(retryAfterMs),
  },
  async ({ user, now }, req) => {
    const limit = burstLimit(`jobs-events:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed) return tooMany(limit.retryAfterMs);
    const data = await eventOf(req);
    const db = await getDb();
    if (data.kind === "impressions") {
      const { requestId, variant, resumeHash, jobs } = data;
      await logImpressions(db, { userId: user.id, requestId, variant, resumeHash, now }, jobs);
    } else {
      await logAction(db, user.id, data, now);
    }
    return ok({}, { headers: NO_STORE });
  },
);
