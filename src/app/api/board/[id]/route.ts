import { boardJobAlone } from "@/features/board/lib/board";
import { boardJob, cachedFor, jobCache } from "@/features/board/lib/http";
import { ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One job as the public board shows it, for anyone: never its apply link, board id or whole post. A Pro member's
// browser asks /api/jobs/links (links) and /api/jobs/[id] (the post) for those.
export const GET = boardJob(
  "board.job",
  "Couldn't open that job. Please try again.",
  async (db, id) => {
    const job = await boardJobAlone(db, id);
    return job && ok({ job }, cachedFor(await jobCache()));
  },
);
