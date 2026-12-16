import { z } from "zod";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { withApiLocale } from "@/lib/api/localize";
import { rejectCrossSite, rejectNonJson } from "@/lib/auth/route-guards";
import { getCurrentUser } from "@/lib/auth/session";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { award, readPoints } from "@/lib/points/points";
import { rateLimit, retryAfterHeader } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 60;
// A ♥ on a job card only lives in the browser, so it is the one step that reports its own point.
const LikeSchema = z.object({ kind: z.literal("like"), jobId: z.uuid() });

export const GET = withApiLocale(async function GET(): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in first.", 401, NO_STORE);
    const points = await readPoints(await getDb(), user.id, Date.now());
    return ok({ points }, { headers: NO_STORE });
  } catch (error) {
    log.error("points.read_failed", error);
    return fail("server_error", "Something went wrong. Please try again.", 500, NO_STORE);
  }
});

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in first.", 401, NO_STORE);
    const limit = await rateLimit(`points:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed) {
      return fail("rate_limited", "Too many at once. Try again in a minute.", 429, {
        ...NO_STORE,
        ...retryAfterHeader(limit.retryAfterMs),
      });
    }
    const body = await readJson(req, LikeSchema);
    if (!body.ok) return fail("bad_request", "That didn't look right.", 400, NO_STORE);
    await award(await getDb(), user.id, "like", body.data.jobId, Date.now());
    return ok({}, { headers: NO_STORE });
  } catch (error) {
    log.error("points.award_failed", error);
    return fail(
      "server_error",
      "Couldn't note that. It doesn't change anything else.",
      500,
      NO_STORE,
    );
  }
});
