import { z } from "zod";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { isAuthorizedCron } from "@/lib/cron/auth";
import { readJson } from "@/lib/http";
import { rebuildMatchIndex } from "@/lib/job-feed/match-index";
import {
  saveTitleVectors,
  titleVectorRowSchema,
  waitingLimit,
  waitingTitles,
} from "@/lib/job-feed/title-vectors";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// For a manual run only: the daily workflow does these steps on GitHub's runner straight against the
// database (scripts/title-vectors-ci.ts, the same functions), so they spend none of Vercel's daily CPU.
// GET lists the titles waiting, POST saves their vectors from scripts/title-vectors.py, and
// rebuild: true then rebuilds the match index.
const VectorsSchema = z.object({
  vectors: z.array(titleVectorRowSchema).max(1_000),
  rebuild: z.boolean().default(false),
});

function refused(job: string): Response {
  log.warn("cron.unauthorized", { job });
  return fail("unauthorized", "Not allowed.", 401, NO_STORE);
}

export async function GET(req: Request): Promise<Response> {
  if (!isAuthorizedCron(req)) return refused("title-vectors");
  const limit = waitingLimit(new URL(req.url).searchParams.get("limit"));
  try {
    const keys = await waitingTitles(await getDb(), limit);
    return ok({ keys }, { headers: NO_STORE });
  } catch (error) {
    log.error("cron.title_vectors.list_failed", error);
    return fail("server_error", "The job failed.", 500, NO_STORE);
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!isAuthorizedCron(req)) return refused("title-vectors");
  const body = await readJson(req, VectorsSchema);
  if (!body.ok) return fail("bad_request", body.message, 400, NO_STORE);
  try {
    const db = await getDb();
    const now = Date.now();
    const saved = await saveTitleVectors(db, body.data.vectors);
    const indexed = body.data.rebuild ? await rebuildMatchIndex(db, now) : null;
    log.info("cron.title_vectors.done", { saved, indexed: indexed ?? -1 });
    return ok({ saved, indexed }, { headers: NO_STORE });
  } catch (error) {
    log.error("cron.title_vectors.save_failed", error);
    return fail("server_error", "The job failed.", 500, NO_STORE);
  }
}
