import { BOARD_JOB_CACHE, boardJob, cachedFor } from "@/features/board/lib/http";
import { boardMore } from "@/features/board/lib/more";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Jobs like this one at other companies, and its company's other jobs, at most 4 each (features/board/lib/more.ts): public
// board rows only, never an apply link, board id or post text.
export const GET = boardJob(
  "board.more",
  "Couldn't load similar jobs. Please try again.",
  async (db, id) => {
    const more = await boardMore(db, id);
    return more && ok(more, cachedFor(BOARD_JOB_CACHE));
  },
);
