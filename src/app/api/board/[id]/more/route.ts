import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { BAD_CACHE, BOARD_JOB_CACHE, limitBoard } from "@/lib/board/http";
import { boardMore } from "@/lib/board/more";
import { listingIdOf } from "@/lib/job-feed/codes";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Jobs like this one at other companies, and its company's other jobs, at most 4 each (lib/board/more.ts): public
// board rows only, never an apply link, board id or post text.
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
    const more = await boardMore(await getDb(), id);
    if (!more)
      return fail("not_found", "That job isn't here any more.", 404, {
        "Cache-Control": BAD_CACHE,
      });
    return ok(more, { headers: { "Cache-Control": BOARD_JOB_CACHE } });
  } catch (error) {
    log.error("board.more_failed", error);
    return fail("server_error", "Couldn't load similar jobs. Please try again.", 500, NO_STORE);
  }
});
