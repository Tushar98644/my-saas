import { NextResponse, type NextRequest } from "next/server";
import { loginHref, safeNextPath } from "@/features/account/components/sign-in/next-path";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { finishOAuthSignIn } from "@/features/auth/lib/oauth";
import { withApiLocale } from "@/lib/api/localize";
import { clientNetwork } from "@/lib/http";
import { burstAllowed } from "@/lib/limits/burst-limit";
import { log } from "@/lib/log";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A class signing in together comes from one address.
const TRIES_PER_HOUR = 40;

export const GET = withApiLocale(async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const next = safeNextPath(params.get("next"));
  const code = params.get("code");
  try {
    // Each try asks Supabase, whose own limit counts our server as one caller: a made-up code must not use it up.
    const mayTry = burstAllowed(`oauth:${clientNetwork(req)}`, TRIES_PER_HOUR, HOUR_MS);
    const user = code && mayTry ? await finishOAuthSignIn(code) : null;
    if (user) {
      const done = NextResponse.redirect(new URL(next, req.url));
      // The page it lands on shows the person at once instead of guessing "signed out" (session-hint.ts).
      done.headers.append("Set-Cookie", sessionHintHeader(user.id));
      return noStore(done);
    }
  } catch (error) {
    log.error("auth.oauth_callback_failed", error);
  }
  if (params.has("error"))
    log.info("auth.oauth_cancelled", { reason: params.get("error")?.slice(0, 64) });
  const login = new URL(loginHref(next), req.url);
  login.searchParams.set("error", "google");
  return noStore(NextResponse.redirect(login));
});

// It carries session cookies: no shared cache may keep it.
function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}
