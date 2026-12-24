import { jobsMadeAt } from "@/features/jobs/lib/files/read";
import { BAD_CACHE, BOARD_POST_CACHE, boardJob, cachedFor } from "@/features/board/lib/http";
import { publicRow } from "@/features/jobs/lib/companies/public-search";
import { readFullPost, readsLive } from "@/features/jobs/lib/read/full-post";
import { openingLines } from "@/features/jobs/lib/match/paywall";
import { detailOf } from "@/features/jobs/lib/read/records";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The first lines only: the rest takes a free account. Never the apply link, board id or source.
export const GET = boardJob(
  "board.post",
  "Couldn't open that job. Please try again.",
  async (db, id) => {
    // Read from the job's own card: the whole list takes a cold server a second to load.
    const row = await publicRow(db, id, (await jobsMadeAt()) ?? Date.now());
    if (!row) return null;
    const job = detailOf(row);
    const { text, posting } = await readFullPost(job);
    const missed = readsLive(job) && !posting;
    return ok(openingLines(text), cachedFor(missed ? BAD_CACHE : BOARD_POST_CACHE));
  },
);
