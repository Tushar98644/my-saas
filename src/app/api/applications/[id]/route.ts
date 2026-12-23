import { hasProTools } from "@/config/plans";
import { accountRoute, bodyOf, userRoute } from "@/features/auth/lib/user-route";
import type { AccountId } from "@/features/auth/lib/session";
import { trackStatusChanges } from "@/lib/analytics/retention";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import {
  UpdateApplicationSchema,
  type ApplicationResponse,
  type ApplicationThreadResponse,
  type EmptyOk,
} from "@/lib/api/types";
import { ApplicationIdSchema } from "@/features/applications/lib/validation";
import { dailyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { INVALID, NOT_FOUND, SIGN_IN } from "../messages";
import { deleteApplication, updateApplication } from "../records";
import { threadOf, threadReads } from "../thread";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const EMPTY: Omit<EmptyOk, "ok"> = {};

function isApplicationId(id: string): boolean {
  return ApplicationIdSchema.safeParse(id).success;
}

export const GET = accountRoute(
  {
    signIn: SIGN_IN,
    name: "applications.thread",
    failed: "Couldn't load that application. Please try again.",
    readsFor: async (_req: Request, { params }: Context) => {
      const { id } = await params;
      return (userId: AccountId) => threadReads(userId, isApplicationId(id) ? id : null);
    },
    // On Pro it carries its job's link, whichever job it names. Past the day's, the application still opens, without it.
    counted: hasProTools,
    limit: () => dailyJobs("links"),
  },
  async ({ user, rows, refused }) => {
    const thread = await threadOf(rows, !refused && seesFullJobs(user));
    if (!thread) return fail("not_found", NOT_FOUND, 404, NO_STORE);
    const response: Omit<ApplicationThreadResponse, "ok"> = { thread };
    return ok(response, { headers: NO_STORE });
  },
);

// Another account's id gets the same 404 as one that never existed, so ids can't be probed.
export const PATCH = userRoute(
  {
    signIn: SIGN_IN,
    name: "applications.update",
    failed: "Couldn't save that change. Please try again.",
  },
  async (user, req: Request, { params }: Context) => {
    const { id } = await params;
    if (!isApplicationId(id)) return fail("not_found", NOT_FOUND, 404);
    const data = await bodyOf(req, UpdateApplicationSchema, INVALID);
    const updated = await updateApplication(user.id, id, data);
    if (!updated) return fail("not_found", NOT_FOUND, 404);
    if (updated.moved) trackStatusChanges(user.id, [updated.moved]);
    const response: Omit<ApplicationResponse, "ok"> = { application: updated.application };
    return ok(response);
  },
);

export const DELETE = userRoute(
  {
    signIn: SIGN_IN,
    name: "applications.delete",
    failed: "Couldn't delete that application. Please try again.",
  },
  async (user, req: Request, { params }: Context) => {
    const { id } = await params;
    if (isApplicationId(id)) await deleteApplication(user.id, id);
    return ok(EMPTY);
  },
);
