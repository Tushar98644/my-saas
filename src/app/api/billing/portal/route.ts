import { fail, ok } from "@/lib/api/respond";
import type { UrlResponse } from "@/lib/api/types";
import { signedIn } from "@/features/auth/lib/session";
import { createPortalUrl } from "@/features/billing/lib";
import { billingFailure, linkLimits, tooManyTries } from "../shared";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

export const POST = withApiLocale(async function POST() {
  try {
    const account = await signedIn({ limits: linkLimits });
    if (!account) return fail("unauthorized", "Sign in to manage your plan.", 401);
    if (account.refused) return tooManyTries(account.refused.result);
    const url = await createPortalUrl(account.user, account.billing);
    return ok({ url } satisfies Omit<UrlResponse, "ok">);
  } catch (error) {
    return billingFailure(error, "portal");
  }
});
