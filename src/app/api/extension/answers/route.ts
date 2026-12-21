import type { RowsOf } from "@/db/together";
import { fail, ok } from "@/lib/api/respond";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import type { AccountId, SignedIn } from "@/features/auth/lib/session";
import { settingsPart } from "@/features/account/lib/settings";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { answersOf, answersPart, saveApplyAnswers } from "@/features/extension/lib/answer-records";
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

const reads = (id: AccountId) => ({ answers: answersPart(id), settings: settingsPart(id) });

type Asking = SignedIn<ReturnType<typeof reads>>;

function respond(
  saved: ApplyAnswers,
  { settings }: RowsOf<ReturnType<typeof reads>>,
  headers: Record<string, string>,
): Response {
  const work = workProfileOf(settings[0] ?? null);
  const response: Omit<ApplyAnswersResponse, "ok"> = {
    answers: withWorkProfile(saved, work.updatedAt === null ? null : work.profile),
    saved,
  };
  return ok(response, { headers });
}

// The answers saved once for application forms, synced across browsers.
export async function GET(req: Request): Promise<Response> {
  const answer = async (account: Asking, headers: Record<string, string>) =>
    fillRequired(account.user, headers) ??
    respond(answersOf(account.rows.answers[0]), account.rows, headers);
  return extensionRoute(req, READ, answer, { reads });
}

// A partial update: only the answers sent change, and a question with an empty answer is forgotten.
export async function POST(req: Request): Promise<Response> {
  const save = async ({ user, rows, now }: Asking, headers: Record<string, string>) => {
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
    const saved = await saveApplyAnswers(user.id, body.data, now, rows.answers[0] ?? null);
    if (!saved) return fail("unauthorized", SIGNED_OUT, 401, headers);
    return respond(saved, rows, headers);
  };
  return extensionRoute(req, WRITE, save, { reads });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
