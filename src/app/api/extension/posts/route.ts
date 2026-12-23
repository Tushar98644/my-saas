import { isPaidPlan, SAVED_JOB_LIMITS } from "@/config/plans";
import { upgradeHeadline } from "@/features/billing/lib/prices";
import { trackJobSaved } from "@/lib/analytics/retention";
import { fail, ok } from "@/lib/api/respond";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { savedPostBoardPath } from "@/features/extension/lib/links";
import { savePost } from "@/features/extension/lib/posts";
import { extensionPreflight, extensionRoute, SIGNED_OUT } from "@/features/extension/lib/route";
import type { SavePostResponse } from "@/features/extension/lib/types";
import { SavePostSchema } from "@/features/extension/lib/validation";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMIT = { name: "save", limit: 120, windowMs: HOUR_MS };

// Save from the badge: a card in To apply with a copy of the post, one per job link.
export async function POST(req: Request): Promise<Response> {
  return extensionRoute(req, LIMIT, async ({ user }, headers) => {
    const wrongType = rejectNonJson(req);
    if (wrongType) return wrongType;
    const body = await readJson(req, SavePostSchema);
    if (!body.ok) {
      log.info("extension.save_bad_request", { reason: body.message });
      return fail(
        "bad_request",
        "Otto couldn't read this job. Reload the page and try again.",
        400,
        headers,
      );
    }
    const max = SAVED_JOB_LIMITS[user.plan];
    const result = await savePost(user.id, body.data, max);
    if (result.status === "no_user") return fail("unauthorized", SIGNED_OUT, 401, headers);
    if (result.status === "bad_url") {
      return fail(
        "bad_request",
        "This page's link can't be saved. Open the job's own page and try again.",
        400,
        headers,
      );
    }
    if (result.status === "limit_reached") {
      return fail(
        "limit_reached",
        `You can keep up to ${max} jobs from Otto for Chrome. Remove some on your Applications page to save more.${isPaidPlan(user.plan) ? "" : ` ${upgradeHeadline()}.`}`,
        429,
        headers,
      );
    }
    log.info("extension.saved", { site: body.data.site, created: result.created });
    if (result.created) trackJobSaved(user.id, "extension");
    const response: Omit<SavePostResponse, "ok"> = {
      post: { ...result.ref, created: result.created },
      boardPath: savedPostBoardPath(result.ref.id),
    };
    return ok(response, { headers, status: result.created ? 201 : 200 });
  });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
