import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardJobById } from "@/lib/board/board";
import { BAD_CACHE, BOARD_POST_CACHE, limitBoard } from "@/lib/board/http";
import { listingIdOf } from "@/lib/job-feed/codes";
import { readFullPost, readsLive } from "@/lib/job-feed/full-post";
import { guestPost } from "@/lib/job-feed/paywall";
import { jobById } from "@/lib/job-feed/records";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One job's description for anyone, signed in or not: whole where its source lets a post be shown again, its
// opening elsewhere (lib/job-feed/paywall.ts). Never the apply link, board id or source. The CDN keeps each a day,
// so the employer's board is asked about once a day and nothing is written to the app's own cache.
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
    const db = await getDb();
    // Only a job the board itself shows: some sources are kept off it.
    const job = (await boardJobById(db, id)) && (await jobById(db, id));
    if (!job)
      return fail("not_found", "That job isn't here any more.", 404, {
        "Cache-Control": BAD_CACHE,
      });
    const { text, posting } = await readFullPost(job);
    // A board that didn't answer is asked again within the hour, not the day.
    const missed = readsLive(job) && !posting;
    return ok(guestPost(job.source, text), {
      headers: { "Cache-Control": missed ? BAD_CACHE : BOARD_POST_CACHE },
    });
  } catch (error) {
    log.error("board.post_failed", error);
    return fail("server_error", "Couldn't open that job. Please try again.", 500, NO_STORE);
  }
});
