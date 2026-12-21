import { sql } from "drizzle-orm";
import { fail } from "@/lib/api/respond";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import type { AccountId, SignedIn } from "@/features/auth/lib/session";
import { countReads } from "@/features/billing/lib/usage/meter-rows";
import { resumeOf, resumePart } from "@/features/extension/lib/fill";
import {
  extensionPreflight,
  extensionRoute,
  fillRequired,
  withExtensionHeaders,
} from "@/features/extension/lib/route";
import { ExtensionAnswerSchema } from "@/features/extension/lib/validation";
import { REQUEST_ID_HEADER } from "@/lib/api/request-id";
import { aiEnabled, isProduction } from "@/lib/env";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { HOUR_MS } from "@/lib/time";
import { ANSWER_ROUTE } from "../../answer/metered";
import { meteredLimit, runMetered } from "../../fix/metered";

export const runtime = "nodejs";
export const maxDuration = 60;

const LIMIT = { name: "answer", limit: 60, windowMs: HOUR_MS };

// Draft with Otto: the app's own answer flow, run for the token's account with the same plan rule, allowance and limits.
export async function POST(req: Request): Promise<Response> {
  // Without the AI key the shared flow writes a sample answer. The web app labels it, but the extension would type it
  // into a real application, so production says Otto can't draft right now instead (no build or store upload needed).
  const cannotDraft = isProduction() && !aiEnabled();
  // Read first, so the resume it names, and the allowance that pays, come with the account.
  const body = await readJson(req, ExtensionAnswerSchema);
  const reads = (id: AccountId, now: number) => ({
    resume: resumePart(id, body.ok ? body.data.resumeId : null),
    ...countReads(id, now),
  });
  type Asking = SignedIn<ReturnType<typeof reads>>;
  const answer = async (account: Asking, headers: Record<string, string>) => {
    const blocked = fillRequired(account.user, headers) ?? rejectNonJson(req);
    if (blocked) return blocked;
    if (cannotDraft)
      return fail(
        "ai_unavailable",
        "Otto couldn't finish that right now. Try again in a minute.",
        502,
        headers,
      );
    if (!body.ok) {
      log.info("extension.answer_bad_request", { reason: body.message });
      return fail("bad_request", ANSWER_ROUTE.copy.invalid, 400, headers);
    }
    const resume = resumeOf(account.rows.resume);
    if (!resume)
      return fail("not_found", "That resume isn't in your account any more.", 404, headers);
    // The id rides in the body, so a retry is replayed rather than paid for again.
    const { requestId } = body.data;
    const inner = new Request(req.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(requestId ? { [REQUEST_ID_HEADER]: requestId } : {}),
      },
      body: JSON.stringify({ resume, job: body.data.job, question: body.data.question }),
    });
    return withExtensionHeaders(await runMetered(inner, ANSWER_ROUTE, account), headers);
  };
  // The app's own limit on answers counts only a call that gets as far as drafting one.
  const drafts = {
    ...meteredLimit(ANSWER_ROUTE.feature),
    when: sql`exists (select from "resume")`,
  };
  return extensionRoute(req, LIMIT, answer, { reads, limits: cannotDraft ? [] : [drafts] });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
