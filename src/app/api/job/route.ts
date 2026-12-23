import { fail, ok } from "@/lib/api/respond";
import { JobRequestSchema, type JobResponse } from "@/lib/api/types";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { readJson } from "@/lib/http";
import {
  JobReadError,
  jobReadMessage,
  parseJobLink,
  readJob,
  type JobTarget,
} from "@/features/jobs/lib/posting";
import { log } from "@/lib/log";
import { limitTool } from "@/lib/api/limits";
import { withApiLocale } from "@/lib/api/localize";
import { retryAfterHeader, waitLong } from "@/lib/limits/rate-limit";

export const runtime = "nodejs";
// A read can chain three requests of up to 8 seconds each, inside a 20 second budget.
export const maxDuration = 30;

const INVALID_LINK = jobReadMessage(new JobReadError("invalid_url"));

function tooMany(retryAfterMs: number, signedOut: boolean): Response {
  const wait = waitLong(retryAfterMs);
  return fail(
    "rate_limited",
    signedOut
      ? `That's all the job links for today. Paste the job text instead, sign in for free, or try again in ${wait}.`
      : `You've read a lot of job links today. Try again in ${wait}, or paste the job text instead.`,
    429,
    retryAfterHeader(retryAfterMs),
  );
}

function readFailure(error: JobReadError): Response {
  if (error.reason === "invalid_url") return fail("bad_request", INVALID_LINK, 400);
  return fail("parse_failed", jobReadMessage(error), 422);
}

// Logs carry the host and outcome only: paths and queries can identify a person's application.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const crossSite = rejectCrossSite(req);
  if (crossSite) {
    log.warn("job.cross_site");
    return crossSite;
  }
  const notJson = rejectNonJson(req);
  if (notJson) return notJson;

  let target: JobTarget | null = null;
  try {
    const body = await readJson(req, JobRequestSchema);
    if (!body.ok) return fail("bad_request", INVALID_LINK, 400);
    try {
      target = parseJobLink(body.data.url);
    } catch (error) {
      if (!(error instanceof JobReadError)) throw error;
      log.info("job.read_refused", { reason: error.reason });
      return readFailure(error);
    }

    const limited = await limitTool(req, "job", { tooMany });
    if (limited) return limited;

    const startedAt = Date.now();
    const host = target.url.hostname;
    try {
      const posting = await readJob(target, startedAt);
      log.info("job.read", {
        host,
        source: posting.source,
        chars: posting.text.length,
        durationMs: Date.now() - startedAt,
      });
      const response: Omit<JobResponse, "ok"> = { posting };
      return ok(response);
    } catch (error) {
      if (!(error instanceof JobReadError)) throw error;
      log.info("job.read_failed", {
        host,
        reason: error.reason,
        detail: error.detail,
        durationMs: Date.now() - startedAt,
      });
      return readFailure(error);
    }
  } catch (error) {
    log.error("job.failed", error, { host: target?.url.hostname });
    return fail("server_error", "Something went wrong reading that link. Please try again.", 500);
  }
});
