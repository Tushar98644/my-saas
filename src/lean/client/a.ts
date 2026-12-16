// The lean pages' one shared script (docs/page-weight/REPORT.md 5 B5), bundled by scripts/lean-build.ts into
// public/_l/a/a.<hash>.js: the menu, the sign-in swap, the language hint, analytics, ?ref=, ?code=,
// where the visitor first came from (signup-source.ts) and a company page's tailor buttons.
// It does what the App Router frame's islands do (site-nav-menu.tsx, language-hint.tsx, analytics.tsx,
// referral-tracker.tsx, signup-source-tracker.tsx, src/proxy.ts keepPromoCode) with no React.
import { loginHref } from "@/components/account/next-path";
import { SESSION_HINT_COOKIE } from "@/components/account/session-hint";
import { ROUTES } from "@/components/site/routes";
import { DEFAULT_LOCALE, matchLocale } from "@/i18n/config";
import { analyticsEnabled, setPageRoute, track, trackPageView } from "@/lib/analytics/client";
import { trackingRefused } from "@/lib/analytics/privacy";
import { captureSignupSource } from "@/lib/analytics/signup-source";
import { startVitals } from "@/lib/analytics/vitals";
import {
  PROMO_COOKIE,
  PROMO_COOKIE_MAX_AGE_S,
  PROMO_PARAM,
  parsePromoCode,
} from "@/lib/billing/promo-code";
import {
  formatRefCookie,
  isReferralCode,
  parseRefCookie,
  REF_COOKIE,
  REF_COOKIE_MAX_AGE_S,
  REF_PARAM,
} from "@/lib/referrals/referrals";

type HintCopy = { text: string; link: string; dismiss: string };

// Each other language's offer to read the page in it (site.languageHint), written in by the build.
declare const __LEAN_HINTS__: Record<string, HintCopy>;

// The same key as language-hint.tsx, so a hint dismissed on any page stays dismissed.
const HINT_DISMISSED_KEY = "otto_language_hint";
// Past this many pixels the nav draws its bottom line (site-nav-menu.tsx).
const SCROLLED_AT = 8;

export function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const part = document.cookie.split("; ").find((entry) => entry.startsWith(prefix));
  return part ? decodeURIComponent(part.slice(prefix.length)) : null;
}

function writeCookie(name: string, value: string, maxAge: number): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

// The menu: one nav that a phone opens as a panel. Escape and a press outside close it, Escape gives focus back.
function menu(): void {
  const header = document.getElementById("hd");
  const button = header?.querySelector("button");
  if (!header || !button) return;
  const panel = header.querySelector("#mn");
  button.setAttribute("aria-controls", "mn");
  button.setAttribute("aria-expanded", "false");
  const setOpen = (open: boolean) => {
    header.classList.toggle("o", open);
    button.setAttribute("aria-expanded", String(open));
  };
  const isOpen = () => header.classList.contains("o");
  button.addEventListener("click", () => setOpen(!isOpen()));
  // A link to the page already open doesn't navigate, so any link in the panel closes it.
  panel?.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (isOpen() && !(event.target instanceof Node && header.contains(event.target)))
      setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen()) return;
    setOpen(false);
    button.focus();
  });
  const onScroll = () => header.classList.toggle("s", window.scrollY > SCROLLED_AT);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

// Signed in (the otto_si hint, src/components/account/session-hint.ts): Dashboard instead of Sign in and the CTA.
function signedInSwap(): void {
  if (readCookie(SESSION_HINT_COOKIE) === null) return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("#mn > a")) {
    const dashboard = link.dataset.d;
    if (dashboard === undefined) {
      link.hidden = true;
    } else {
      link.href = ROUTES.dashboard;
      link.textContent = dashboard;
    }
  }
}

// ?code= keeps a promo code for checkout, as the proxy does on App Router pages (sign-in links carry their own).
export function keepPromo(url: URL): void {
  const code = parsePromoCode(url.searchParams.get(PROMO_PARAM));
  if (!code || url.pathname.startsWith("/auth/")) return;
  writeCookie(PROMO_COOKIE, code, PROMO_COOKIE_MAX_AGE_S);
}

// ?ref= lands an invite (referral-tracker.tsx); the claim and its toast load only while one is pending.
export function captureInvite(url: URL): void {
  const code = url.searchParams.get(REF_PARAM);
  if (code !== null) {
    url.searchParams.delete(REF_PARAM);
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
    if (isReferralCode(code) && !parseRefCookie(readCookie(REF_COOKIE))) {
      writeCookie(REF_COOKIE, formatRefCookie({ code, stage: "landed" }), REF_COOKIE_MAX_AGE_S);
    }
  }
  const cookie = parseRefCookie(readCookie(REF_COOKIE));
  if (cookie && cookie.stage !== "joined" && readCookie(SESSION_HINT_COOKIE) !== null) {
    import("./claim").then(
      ({ claimReferral }) => claimReferral(),
      () => {},
    );
  }
}

function browserLanguages(): readonly string[] {
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

function dismissed(): boolean {
  try {
    return localStorage.getItem(HINT_DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

// The browser's first language this page is published in (its hreflang links), other than English.
export function hintTarget(
  languages: readonly string[],
  available: ReadonlyMap<string, string>,
): { locale: string; href: string } | null {
  for (const tag of languages) {
    const locale = matchLocale(tag);
    if (locale === DEFAULT_LOCALE) return null;
    const href = locale ? available.get(locale) : undefined;
    if (locale && href) return { locale, href };
  }
  return null;
}

// English pages only: offers this page in the browser's language once the page settles, never redirects.
function languageHint(): void {
  if (document.documentElement.lang !== DEFAULT_LOCALE || dismissed()) return;
  const available = new Map<string, string>();
  for (const link of document.querySelectorAll<HTMLLinkElement>("link[rel=alternate][hreflang]")) {
    available.set(link.hreflang, new URL(link.href).pathname);
  }
  const target = hintTarget(browserLanguages(), available);
  const copy = target ? __LEAN_HINTS__[target.locale] : undefined;
  if (!target || !copy) return;
  const show = () => {
    const bar = document.createElement("div");
    bar.className = "lh";
    bar.lang = target.locale;
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", copy.text);
    const text = document.createElement("p");
    const link = document.createElement("a");
    link.href = target.href;
    link.hreflang = target.locale;
    link.textContent = copy.link;
    text.append(`${copy.text} `, link);
    const close = document.createElement("button");
    close.type = "button";
    const label = document.createElement("span");
    label.className = "sr";
    label.textContent = copy.dismiss;
    close.append(label);
    close.addEventListener("click", () => {
      try {
        localStorage.setItem(HINT_DISMISSED_KEY, "1");
      } catch {
        // Private windows can refuse storage; the bar just comes back next time.
      }
      bar.remove();
    });
    bar.append(text, close);
    document.body.append(bar);
  };
  if (typeof window.requestIdleCallback === "function")
    requestIdleCallback(show, { timeout: 3000 });
  else setTimeout(show, 1);
}

// Page views and web vitals for the page's route template (body data-r), as analytics.tsx sends them.
function analytics(): void {
  const route = document.body.dataset.r ?? location.pathname;
  setPageRoute(route);
  if (!analyticsEnabled()) return;
  trackPageView(route, location.pathname);
  startVitals(route);
}

// The studio's address for a job: ?job= opens Tailor with the job read (studio/tailor/job-link-param.tsx).
// Signed out, sign-in comes first (`login`, this language's page) and its ?next= brings the visitor there.
export function tailorHref(job: string, signedIn: boolean, login: string = ROUTES.login): string {
  const studio = `${ROUTES.studio}?${new URLSearchParams({ job })}`;
  return signedIn ? studio : `${login}${loginHref(studio).slice(ROUTES.login.length)}`;
}

// A company page's tailor actions (src/lean/pages/company.tsx: data-c the slug, data-l the sign-in page, data-t
// the label): each job row gets a button, before its posted line, that takes the row's job link to the studio;
// the call to action under the title scrolls to the rows. Both are counted with the slug (the beacon takes 40
// characters).
export function tailorButtons(root: Document = document): void {
  const page = root.querySelector<HTMLElement>(".co[data-c]");
  if (!page) return;
  const company = (page.dataset.c ?? "").slice(0, 40);
  const label = page.dataset.t;
  if (label) {
    for (const row of page.querySelectorAll(".jb li")) {
      const p = root.createElement("p");
      const button = p.appendChild(root.createElement("button"));
      button.type = "button";
      button.textContent = label;
      // Twenty buttons of one name: each says its job to a screen reader.
      button.setAttribute("aria-label", `${label}: ${row.querySelector("a")?.textContent ?? ""}`);
      row.lastElementChild?.before(p);
    }
  }
  page.addEventListener("click", (event) => {
    const action = event.target instanceof Element ? event.target.closest(".ha a, .jb button") : null;
    if (!action) return;
    const job = action.closest("li")?.querySelector("a")?.href;
    track("company_tailor_clicked", { company, place: job ? "job" : "top" });
    if (!job) return;
    action.setAttribute("aria-busy", "true");
    location.assign(tailorHref(job, readCookie(SESSION_HINT_COOKIE) !== null, page.dataset.l));
  });
}

function run(step: () => void): void {
  try {
    step();
  } catch {
    // One part failing (storage, cookies) never stops the others.
  }
}

if (typeof document !== "undefined") {
  const url = new URL(location.href);
  // Before ?ref= and the email tags are taken off the address.
  run(() =>
    captureSignupSource(
      document,
      location.href,
      trackingRefused(navigator, (window as Window & { doNotTrack?: string | null }).doNotTrack),
    ),
  );
  run(menu);
  run(signedInSwap);
  run(() => keepPromo(url));
  run(() => captureInvite(url));
  run(analytics);
  run(languageHint);
  run(() => tailorButtons());
}
