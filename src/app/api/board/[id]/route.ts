import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardJobById } from "@/lib/board/board";
import { BAD_CACHE, BOARD_JOB_CACHE, limitBoard } from "@/lib/board/http";
import { listingIdOf } from "@/lib/job-feed/codes";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One job as the public board shows it, for anyone: never its apply link, board id or post text. A Pro member's
// browser asks /api/jobs/links (links) and /api/jobs/[id] (the post) for those.
export const GET = withApiLocale(async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const id = (await context.params).id;
  if (listingIdOf(id) === null)
    return fail("not_found", "That job isn't here any more.", 404, { "Cache-Control": BAD_CACHE });
  try {
    const hit = await limitBoard(req);
    if (hit)
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    const job = await boardJobById(await getDb(), id);
    if (!job)
      return fail("not_found", "That job isn't here any more.", 404, {
        "Cache-Control": BAD_CACHE,
      });
    return ok({ job }, { headers: { "Cache-Control": BOARD_JOB_CACHE } });
  } catch (error) {
    log.error("board.job_failed", error);
    return fail("server_error", "Couldn't open that job. Please try again.", 500, NO_STORE);
  }
});
