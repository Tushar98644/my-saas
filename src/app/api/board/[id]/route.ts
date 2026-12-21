import { boardJobById } from "@/features/board/lib/board";
import { BOARD_JOB_CACHE, boardJob, cachedFor } from "@/features/board/lib/http";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One job as the public board shows it, for anyone: never its apply link, board id or post text. A Pro member's
// browser asks /api/jobs/links (links) and /api/jobs/[id] (the post) for those.
export const GET = boardJob(
  "board.job",
  "Couldn't open that job. Please try again.",
  async (db, id) => {
    const job = await boardJobById(db, id);
    return job && ok({ job }, cachedFor(BOARD_JOB_CACHE));
  },
);
