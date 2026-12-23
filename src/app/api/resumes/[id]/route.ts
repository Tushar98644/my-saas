import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { isPaidPlan, resumeLimit } from "@/config/plans";
import { trackResumeSaved, trackTailoredCopy } from "@/lib/analytics/retention";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { PutResumeSchema, type EmptyOk, type PutResumeResponse } from "@/lib/api/types";
import { log } from "@/lib/log";
import { planFullText } from "@/features/billing/lib/usage/plan-limits-text";
import { ResumeSchema } from "@/features/resume/lib/validation";
import type { PutResumeResult, ResumeAnswer } from "@/features/resume/lib/sync/api-types";
import { proToolRequired } from "../../pro-tools";
import { copiesFull, deleteBackup, oneBackup, saveBackup } from "../backups";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const SIGN_IN = "Sign in to sync your resumes.";
const EMPTY: Omit<EmptyOk, "ok"> = {};
const SAVED: Omit<PutResumeResponse, "ok"> = { deleted: false };
const FIRST: Omit<PutResumeResponse, "ok"> = { deleted: false, first: true };
const DELETED: Omit<PutResumeResponse, "ok"> = { deleted: true };
const STALE: Omit<PutResumeResult, "ok"> = { deleted: false, stale: true };

function isResumeId(id: string): boolean {
  return ResumeSchema.shape.id.safeParse(id).success;
}

// The account's version this edit was made on (?base=); older clients send none.
function baseOf(req: Request): number | undefined {
  const raw = new URL(req.url).searchParams.get("base");
  return raw !== null && /^\d{1,15}$/.test(raw) ? Number(raw) : undefined;
}

// A tailored copy the list only named (OlderCopy), whole, as it is opened.
export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "resumes.open",
    failed: "Couldn't load your saved resumes. Please try again.",
  },
  async (user, _req: Request, { params }: Context) => {
    const { id } = await params;
    const resume = isResumeId(id) ? await oneBackup(user.id, id) : null;
    if (!resume)
      return fail("not_found", "That resume isn't in your account any more.", 404, NO_STORE);
    const response: Omit<ResumeAnswer, "ok"> = { resume };
    return ok(response, { headers: NO_STORE });
  },
);

export const PUT = userRoute(
  { signIn: SIGN_IN, name: "resumes.save", failed: "Couldn't save your resume. Please try again." },
  async (user, req: Request, { params }: Context) => {
    const { id } = await params;
    if (!isResumeId(id)) return fail("bad_request", "That resume id isn't valid.", 400);
    const data = await bodyOf(
      req,
      PutResumeSchema,
      "That resume couldn't be saved because part of it isn't valid.",
    );
    if (data.id !== id) {
      return fail("bad_request", "The resume doesn't match the address it was sent to.", 400);
    }

    const { status, bytes, created, firstOwn } = await saveBackup(
      user.id,
      data,
      Date.now(),
      resumeLimit(user.plan),
      baseOf(req),
      !isPaidPlan(user.plan),
    );
    if (status === "no_user") {
      log.info("resumes.write_after_account_deleted");
      return fail("unauthorized", SIGN_IN, 401);
    }
    if (status === "too_large") {
      log.warn("resumes.too_large", { bytes });
      return fail(
        "too_large",
        "That resume is too long to back up. Shorten it a little and it will save again.",
        413,
      );
    }
    if (status === "copies_full") {
      log.info("resumes.copies_full", { plan: user.plan });
      return copiesFull();
    }
    if (status === "limit_reached" || status === "plan_limit") {
      if (!isPaidPlan(user.plan)) return proToolRequired(user, "resumes");
      log.info("resumes.limit_reached", { plan: user.plan, ceiling: status === "limit_reached" });
      return fail("limit_reached", planFullText("resumes", user.plan), 429);
    }
    if (status === "deleted") {
      log.info("resumes.write_after_delete");
      return ok(DELETED);
    }
    if (created && data.tailor) trackTailoredCopy(user.id);
    if (created && !data.tailor && data.source !== "sample") {
      trackResumeSaved(user.id, { source: data.source, first: firstOwn });
    }
    if (status === "stale") log.info("resumes.stale_write");
    // The first one of its own sends the browser on to its matches (first-matches.ts).
    return ok(status === "stale" ? STALE : firstOwn ? FIRST : SAVED);
  },
);

export const DELETE = userRoute(
  {
    signIn: SIGN_IN,
    name: "resumes.delete",
    failed: "Couldn't delete that resume. Please try again.",
  },
  async (user, _req: Request, { params }: Context) => {
    const { id } = await params;
    if (isResumeId(id)) await deleteBackup(user.id, id);
    return ok(EMPTY);
  },
);
