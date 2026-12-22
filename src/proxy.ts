import { NextResponse, type NextRequest } from "next/server";
import { loginVariant } from "@/features/account/components/sign-in/login-heading";
import { loginHref } from "@/features/account/components/sign-in/next-path";
import { ROUTES } from "@/components/site/routes";
import {
  internalPath,
  LOCALE_COOKIE,
  localeCookieOptions,
  routeLocale,
  type LocaleRoute,
} from "@/i18n/routing";
import { DEV_SESSION_COOKIE, devAuthActive } from "@/features/auth/lib/dev-mode";
import { keepPromoCode } from "@/features/billing/lib/promo-code";
import { isWithin, requestedPathWithin } from "@/lib/request-path";
import { isAuthCookie } from "@/features/auth/lib/supabase/cookies";

export const DASHBOARD_PATH = "/dashboard";

export async function proxy(request: NextRequest) {
  return keepPromoCode(request, await routeRequest(request));
}

async function routeRequest(request: NextRequest) {
  // Locale first; everything after it sees the path the visitor sees, without a locale prefix.
  const route = routeLocale(request.nextUrl.pathname, request.cookies.get(LOCALE_COOKIE)?.value);
  if (route.action === "redirect") return localeRedirect(request, route);
  const pathname = route.action === "serve" ? route.pathname : request.nextUrl.pathname;
  const dev = devAuthActive();
  const app = isWithin(pathname, DASHBOARD_PATH);
  if (app && !hasSessionCookie(request, dev)) {
    // No cookie to clear, so sign-in comes at once instead of after the page and /api/auth/expired.
    const next = requestedPathWithin(`${pathname}${request.nextUrl.search}`, DASHBOARD_PATH);
    return NextResponse.redirect(new URL(loginHref(next), request.url));
  }
  // Every page is a kept file, and the first API call it makes refreshes the session.
  if (route.action === "pass") return NextResponse.next();
  // /login is static; a next that names why it asks gets that heading's own static page, at the same address.
  const variant =
    pathname === ROUTES.login ? loginVariant(request.nextUrl.searchParams.get("next")) : null;
  const page = internalPath(route.locale, variant ? `${ROUTES.login}/${variant}` : pathname);
  if (page === request.nextUrl.pathname) return NextResponse.next();
  return NextResponse.rewrite(new URL(`${page}${request.nextUrl.search}`, request.url));
}

function localeRedirect(
  request: NextRequest,
  route: Extract<LocaleRoute, { action: "redirect" }>,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = route.pathname;
  const response = NextResponse.redirect(url, route.status);
  if (route.cookie) response.cookies.set(LOCALE_COOKIE, route.cookie, localeCookieOptions());
  return response;
}

function hasSessionCookie(request: NextRequest, dev: boolean): boolean {
  if (dev) return Boolean(request.cookies.get(DEV_SESSION_COOKIE)?.value);
  return request.cookies
    .getAll()
    .some(({ name }) => isAuthCookie(name) && !name.includes("-code-verifier"));
}

// Only the pages that need a run at all: the extension's; and the dashboard, the studio, /account and /login when
// something changes what they show: a language in the address, the language cookie
// (LOCALE_COOKIE) or the ?next= that picks /login's heading. Anything else is the same file for everyone and each run
// here is billed CPU, so next.config.ts does this file's work for it on the CDN: English from /en, /en/* moves for
// good, and an address that is no page goes to the 404. API routes refresh the session themselves.
// A promo link (?code=, PROMO_PARAM) to a page still comes here, which keeps the code in a cookie; the lean pages keep it
// with their own script (src/lean/client/a.ts). Next also matches each matcher with .rsc and .segments suffixes.
export const config = {
  matcher: [
    "/:lang(en|es|pt-br|fr|de)?/:page(extension)/:path*",
    "/:lang(en|es|pt-br|fr|de)/:page(dashboard|studio|account|login)/:path*",
    {
      source: "/:page(dashboard|studio|account)/:path*",
      has: [{ type: "cookie", key: "otto_lang" }],
    },
    { source: "/login/:path*", has: [{ type: "query", key: "next" }] },
    {
      source:
        "/:lang(en|es|pt-br|fr|de)?/:page(dashboard|studio|account|login|companies|startup-jobs|map|salaries|chrome-extension|free-tools|pricing|about|acceptable-use|does-my-resume-sound-like-ai|interview-thank-you-email|is-this-job-a-scam|job-application-tracker|job-match|job-post-checker|notice-period-calculator|privacy|refunds|resignation-letter-generator|resume-builder|resume-bullet-checker|resume-checker|resume-templates|students|terms|two-weeks-notice-letter)/:path*",
      has: [{ type: "query", key: "code" }],
    },
    { source: "/:lang(en|es|pt-br|fr|de)?", has: [{ type: "query", key: "code" }] },
  ],
};
