import { boardJobById } from "@/features/board/lib/board";
import { BAD_CACHE, BOARD_POST_CACHE, boardJob, cachedFor } from "@/features/board/lib/http";
import { readFullPost, readsLive } from "@/features/jobs/lib/feed/full-post";
import { openingLines } from "@/features/jobs/lib/feed/paywall";
import { jobById } from "@/features/jobs/lib/feed/records";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The first lines of one job's description, for anyone (features/jobs/lib/feed/paywall.ts): the rest takes a free account, through
// /api/jobs/[id]. Never the apply link, board id or source. The CDN keeps each a day,
// so the employer's board is asked about once a day and nothing is written to the app's own cache.
export const GET = boardJob(
  "board.post",
  "Couldn't open that job. Please try again.",
  async (db, id) => {
    // Only a job the board itself shows: some sources are kept off it.
    const [shown, job] = await Promise.all([boardJobById(db, id), jobById(db, id)]);
    if (!shown || !job) return null;
    const { text, posting } = await readFullPost(job);
    // A board that didn't answer is asked again within the hour, not the day.
    const missed = readsLive(job) && !posting;
    return ok(openingLines(text), cachedFor(missed ? BAD_CACHE : BOARD_POST_CACHE));
  },
);
