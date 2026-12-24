import { boardJob, cachedFor, jobCache } from "@/features/board/lib/http";
import { boardMore } from "@/features/board/lib/more";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public board rows only: never an apply link, board id or post text.
export const GET = boardJob(
  "board.more",
  "Couldn't load similar jobs. Please try again.",
  async (db, id) => {
    const more = await boardMore(db, id);
    return more && ok(more, cachedFor(await jobCache()));
  },
);
