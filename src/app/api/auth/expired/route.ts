import { NextResponse, type NextRequest } from "next/server";
import { loginHref, safeNextPath } from "@/features/account/components/sign-in/next-path";
import { clearSession, getCurrentUser } from "@/features/auth/lib/session";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Safe as a GET: a working session is never touched.
export const GET = withApiLocale(async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get("next"));
  if (await getCurrentUser()) return NextResponse.redirect(new URL(next, req.url));
  await clearSession();
  return NextResponse.redirect(new URL(loginHref(next), req.url));
});
