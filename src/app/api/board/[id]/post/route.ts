import { jobsMadeAt } from "@/features/jobs/lib/files/read";
import { BAD_CACHE, BOARD_POST_CACHE, boardJob, cachedFor } from "@/features/board/lib/http";
import { publicRow } from "@/features/jobs/lib/companies/public-search";
import { readFullPost, readsLive } from "@/features/jobs/lib/read/full-post";
import { openingLines } from "@/features/jobs/lib/match/paywall";
import { detailOf } from "@/features/jobs/lib/read/records";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The first lines of one job's description, for anyone (features/jobs/lib/match/paywall.ts): the rest takes a free account, through
// /api/jobs/[id]. Never the apply link, board id or source. The CDN keeps each a day,
// so the employer's board is asked about once a day and nothing is written to the app's own cache.
export const GET = boardJob(
  "board.post",
  "Couldn't open that job. Please try again.",
  async (db, id) => {
    // Only a job the board itself shows (some sources are kept off it), told from the job's own card: this is asked
    // for every job opened, and the whole list takes a cold server a second to load.
    const row = await publicRow(db, id, (await jobsMadeAt()) ?? Date.now());
    if (!row) return null;
    const job = detailOf(row);
    const { text, posting } = await readFullPost(job);
    // A board that didn't answer is asked again within the hour, not the day.
    const missed = readsLive(job) && !posting;
    return ok(openingLines(text), cachedFor(missed ? BAD_CACHE : BOARD_POST_CACHE));
  },
);
