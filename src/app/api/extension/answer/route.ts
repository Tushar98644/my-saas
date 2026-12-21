import { fail } from "@/lib/api/respond";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { readResume } from "@/features/extension/lib/fill";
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
import { runMetered } from "../../fix/metered";

export const runtime = "nodejs";
export const maxDuration = 60;

const LIMIT = { name: "answer", limit: 60, windowMs: HOUR_MS };

// Draft with Otto: the app's own answer flow, run for the token's account with the same plan rule, allowance and limits.
export async function POST(req: Request): Promise<Response> {
  return extensionRoute(req, LIMIT, async ({ user }, headers) => {
    const blocked = fillRequired(user, headers) ?? rejectNonJson(req);
    if (blocked) return blocked;
    // Without the AI key the shared flow writes a sample answer. The web app labels it, but the extension would type it
    // into a real application, so production says Otto can't draft right now instead (no build or store upload needed).
    if (isProduction() && !aiEnabled())
      return fail(
        "ai_unavailable",
        "Otto couldn't finish that right now. Try again in a minute.",
        502,
        headers,
      );
    const body = await readJson(req, ExtensionAnswerSchema);
    if (!body.ok) {
      log.info("extension.answer_bad_request", { reason: body.message });
      return fail("bad_request", ANSWER_ROUTE.copy.invalid, 400, headers);
    }
    const resume = await readResume(user.id, body.data.resumeId);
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
    return withExtensionHeaders(await runMetered(inner, ANSWER_ROUTE, async () => user), headers);
  });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
