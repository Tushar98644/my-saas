import { fail, ok } from "@/lib/api/respond";
import type { EmptyOk } from "@/lib/api/types";
import { rejectCrossSite } from "@/features/auth/lib/route-guards";
import { clearSession } from "@/features/auth/lib/session";
import { log } from "@/lib/log";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

// JSON-only: another site's auto-submitted form could still sign people out via Set-Cookie.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const crossSite = rejectCrossSite(req);
  if (crossSite) return crossSite;
  try {
    await clearSession();
    const response: Omit<EmptyOk, "ok"> = {};
    return ok(response);
  } catch (error) {
    log.error("auth.logout_failed", error);
    return fail("server_error", "Couldn't sign you out. Please try again.", 500);
  }
});
