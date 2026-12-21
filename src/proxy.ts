import { NextResponse, type NextRequest } from "next/server";
import { loginVariant } from "@/features/account/components/login-heading";
import { loginHref } from "@/features/account/components/next-path";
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
import { isWithin, requestedPathWithin, setRequestPath } from "@/lib/request-path";
import { isAuthCookie } from "@/features/auth/lib/supabase/cookies";
import {
  rewriteKeepingSession,
  updateSession,
  type SessionUpdate,
} from "@/features/auth/lib/supabase/proxy";

export const DASHBOARD_PATH = "/dashboard";

export async function proxy(request: NextRequest) {
  return keepPromoCode(request, await routeRequest(request));
}

// The redirect trusts the JWT only; /dashboard verifies it and clears dead cookies (no loop).
async function routeRequest(request: NextRequest) {
  // Locale first; everything after it sees the path the visitor sees, without a locale prefix.
  const route = routeLocale(request.nextUrl.pathname, request.cookies.get(LOCALE_COOKIE)?.value);
  if (route.action === "redirect") return localeRedirect(request, route);
  const pathname = route.action === "serve" ? route.pathname : request.nextUrl.pathname;
  // The dashboard layout sends a signed-out visitor to sign in, then back to this exact page.
  setRequestPath(request.headers, request.nextUrl);
  const dev = devAuthActive();
  if (isWithin(pathname, DASHBOARD_PATH) && !hasSessionCookie(request, dev)) {
    // No cookie to clear, so sign-in comes at once instead of after the dashboard and /api/auth/expired.
    const next = requestedPathWithin(`${pathname}${request.nextUrl.search}`, DASHBOARD_PATH);
    return NextResponse.redirect(new URL(loginHref(next), request.url));
  }
  const { response } = dev ? devSession(request) : await updateSession(request);
  if (route.action === "pass") return response;
  // /login is static; a next that names why it asks gets that heading's own static page, at the same address.
  const variant =
    pathname === ROUTES.login ? loginVariant(request.nextUrl.searchParams.get("next")) : null;
  const page = internalPath(route.locale, variant ? `${ROUTES.login}/${variant}` : pathname);
  if (page === request.nextUrl.pathname) return response;
  return rewriteKeepingSession(
    response,
    request,
    new URL(`${page}${request.nextUrl.search}`, request.url),
  );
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

function devSession(request: NextRequest): SessionUpdate {
  return {
    response: NextResponse.next({ request }),
    signedIn: Boolean(request.cookies.get(DEV_SESSION_COOKIE)?.value),
  };
}

// API routes refresh the session themselves; refreshing here too would double it.
// The home page, the job board's other pages, and the company and startup job pages are the same file for everyone, and
// each run here is billed CPU, so their page loads, and every request for a detail page, skip this file:
// next.config.ts does its work for them on the CDN (English from /en, /en/* moves for good). Next also matches each
// matcher with .rsc and .segments suffixes, so in-app navigations to an index page (/companies.rsc) still come here.
// A promo link (?code=, PROMO_PARAM) still comes here, which keeps the code in a cookie.
// Lean pages (src/lean/paths.ts: the salary hub and amounts) and their files under /_l/ never come here: they are static
// files behind next.config.ts rewrites, and their own script keeps a ?code= (src/lean/client/a.ts).
// So do the startup hiring report (and its CSV) and hiring signals (ISR route handlers, src/lean/paths.ts LIST_ROUTES).
// And the tool, about and legal pages (next.config.ts PROXY_FREE_PATHS).
// And the guide pages (resume examples, blog, comparisons, ATS guides: files like the salary pages, GUIDE_ROUTES).
export const config = {
  matcher: [
    "/((?!$|(?:en|es|pt-br|fr|de)$|_next/static|_next/image|favicon\\.ico|icon|apple-icon|opengraph-image|robots\\.txt|sitemap\\.xml|api/|_l/|board/|(?:(?:en|es|pt-br|fr|de)/)?(?:companies|company|startup-jobs|jobs|map|salaries|chrome-extension|free-tools|pricing)(?:/|$)|(?:(?:en|es|pt-br|fr|de)/)?salary-to-hourly-calculator(?:/|$)|(?:(?:en|es|pt-br|fr|de)/)?(?:startup-hiring-report|hiring-signals)(?:/|$)|(?:(?:en|es|pt-br|fr|de)/)?(?:resume-examples|blog|compare|ats)(?:/|$)|(?:(?:en|es|pt-br|fr|de)/)?(?:about|acceptable-use|does-my-resume-sound-like-ai|interview-thank-you-email|is-this-job-a-scam|job-application-tracker|job-match|job-post-checker|notice-period-calculator|privacy|refunds|resignation-letter-generator|resume-builder|resume-bullet-checker|resume-checker|resume-templates|students|terms|two-weeks-notice-letter)$|md/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|md|woff2?|ttf|otf)$).*)",
    {
      source:
        "/:lang(en|es|pt-br|fr|de)?/:page(companies|startup-jobs|map|salaries|chrome-extension|free-tools|pricing|about|acceptable-use|does-my-resume-sound-like-ai|interview-thank-you-email|is-this-job-a-scam|job-application-tracker|job-match|job-post-checker|notice-period-calculator|privacy|refunds|resignation-letter-generator|resume-builder|resume-bullet-checker|resume-checker|resume-templates|students|terms|two-weeks-notice-letter)/:path*",
      has: [{ type: "query", key: "code" }],
    },
    { source: "/:lang(en|es|pt-br|fr|de)?", has: [{ type: "query", key: "code" }] },
  ],
};
