import { fail, ok } from "@/lib/api/respond";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { readWorkProfile } from "@/features/eligibility/lib/records";
import { readApplyAnswers, saveApplyAnswers } from "@/features/extension/lib/answer-records";
import { withWorkProfile, type ApplyAnswers } from "@/features/extension/lib/answers";
import {
  extensionPreflight,
  extensionRoute,
  fillRequired,
  SIGNED_OUT,
} from "@/features/extension/lib/route";
import type { ApplyAnswersResponse } from "@/features/extension/lib/types";
import { ApplyAnswersPatchSchema } from "@/features/extension/lib/validation";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const READ = { name: "answers", limit: 240, windowMs: HOUR_MS };
const WRITE = { name: "answers_save", limit: 120, windowMs: HOUR_MS };

// The work profile is read beside the answers, not after them.
async function respond(
  userId: string,
  answers: ApplyAnswers | Promise<ApplyAnswers>,
  headers: Record<string, string>,
): Promise<Response> {
  const [saved, work] = await Promise.all([answers, readWorkProfile(userId)]);
  const response: Omit<ApplyAnswersResponse, "ok"> = {
    answers: withWorkProfile(saved, work.updatedAt === null ? null : work.profile),
    saved,
  };
  return ok(response, { headers });
}

// The answers saved once for application forms, synced across browsers.
export async function GET(req: Request): Promise<Response> {
  return extensionRoute(req, READ, async ({ user }, headers) => {
    const blocked = fillRequired(user, headers);
    if (blocked) return blocked;
    return respond(user.id, readApplyAnswers(user.id), headers);
  });
}

// A partial update: only the answers sent change, and a question with an empty answer is forgotten.
export async function POST(req: Request): Promise<Response> {
  return extensionRoute(req, WRITE, async ({ user }, headers) => {
    const blocked = fillRequired(user, headers) ?? rejectNonJson(req);
    if (blocked) return blocked;
    const body = await readJson(req, ApplyAnswersPatchSchema);
    if (!body.ok) {
      log.info("extension.answers_bad_request", { reason: body.message });
      return fail(
        "bad_request",
        "Otto couldn't read those answers. Check them and try again.",
        400,
        headers,
      );
    }
    const saved = await saveApplyAnswers(user.id, body.data);
    if (!saved) return fail("unauthorized", SIGNED_OUT, 401, headers);
    return respond(user.id, saved, headers);
  });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
