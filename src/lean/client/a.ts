// The lean pages' one shared script (docs/page-weight/REPORT.md 5 B5), bundled by scripts/site-build/lean-build.ts into
// public/_l/a/a.<hash>.js: the menu, the sign-in swap, the language hint, analytics, ?code=,
// where the visitor first came from (signup-source.ts), a company page's job row actions and its alert form's script.
// It does what the App Router frame's islands do (site-nav-menu.tsx, language-hint.tsx, analytics.tsx,
// signup-source-tracker.tsx, src/proxy.ts keepPromoCode) with no React.
import { loginHref } from "@/features/account/components/sign-in/next-path";
import { SESSION_HINT_COOKIE } from "@/features/account/components/sign-in/session-hint";
import { ROUTES } from "@/components/site/routes";
import { DEFAULT_LOCALE, matchLocale } from "@/i18n/config";
import { analyticsEnabled, setPageRoute, track, trackPageView } from "@/lib/analytics/client";
import { trackingRefused } from "@/lib/analytics/privacy";
import { captureSignupSource } from "@/lib/analytics/signup-source";
import { startVitals } from "@/lib/analytics/vitals";
import { showPageLoader } from "@/lib/page-loader";
import {
  PROMO_COOKIE,
  PROMO_COOKIE_MAX_AGE_S,
  PROMO_PARAM,
  parsePromoCode,
} from "@/features/billing/lib/promo-code";
import { JOB_MATCH_PARAM } from "@/content/paths";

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

// Signed in (the otto_si hint, src/features/account/components/sign-in/session-hint.ts): Dashboard instead of Sign in and the CTA.
function signedInSwap(): void {
  if (readCookie(SESSION_HINT_COOKIE) === null) return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("#mn > div > a")) {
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

// The free match check with a job's post read in from its link (job-match-tool.tsx reads ?job=), at `check`, this
// language's /job-match.
export function matchHref(job: string, check: string): string {
  return `${check}?${new URLSearchParams({ [JOB_MATCH_PARAM]: job })}`;
}

// Where a job row without its link (the paywall, src/lean/pages/job-rows.tsx Title) sends its tailor button: the Jobs
// tab opens the job by its id ready to tailor (use-job-actions.ts tailorById), after sign-in when signed out.
export function jobsTailorHref(
  id: string,
  signedIn: boolean,
  login: string = ROUTES.login,
): string {
  const jobs = `${ROUTES.dashboardJobs}?${new URLSearchParams({ tailor: id })}`;
  return signedIn ? jobs : `${login}${loginHref(jobs).slice(ROUTES.login.length)}`;
}

// A company page's job row actions (src/lean/pages/company.tsx: data-c the slug, data-l the sign-in page, data-m the
// match check, data-s and data-t the labels): each row gets "See your match", a link to the free match check with the
// row's post, and a button that takes the post to the studio, both before its posted line. Both are counted with the
// slug (the beacon takes 40 characters).
export function tailorButtons(root: Document = document): void {
  const page = root.querySelector<HTMLElement>(".co[data-c]");
  if (!page) return;
  const company = (page.dataset.c ?? "").slice(0, 40);
  const { m: check, s: matchLabel, t: label } = page.dataset;
  if (label) {
    for (const row of page.querySelectorAll(".jb li")) {
      const p = root.createElement("p");
      p.className = "ja";
      const job = row.querySelector<HTMLAnchorElement>(":scope > a");
      const title = row.querySelector(":scope > a, :scope > [data-j]")?.textContent ?? "";
      if (check && matchLabel && job) {
        const match = p.appendChild(root.createElement("a"));
        match.href = matchHref(job.href, check);
        match.textContent = matchLabel;
        // Twenty links and buttons of one name: each says its job to a screen reader.
        match.setAttribute("aria-label", `${matchLabel}: ${title}`);
      }
      const button = p.appendChild(root.createElement("button"));
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-label", `${label}: ${title}`);
      row.lastElementChild?.before(p);
    }
  }
  page.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".ja a")) {
      track("company_match_clicked", { company });
      return;
    }
    const action = target?.closest(".jb button");
    if (!action) return;
    const row = action.closest("li");
    const job = row?.querySelector<HTMLAnchorElement>(":scope > a")?.href;
    const id = row?.querySelector<HTMLElement>(":scope > [data-j]")?.dataset.j;
    track("company_tailor_clicked", { company, place: "job" });
    const signedIn = readCookie(SESSION_HINT_COOKIE) !== null;
    const next = job
      ? tailorHref(job, signedIn, page.dataset.l)
      : id
        ? jobsTailorHref(id, signedIn, page.dataset.l)
        : null;
    if (!next) return;
    action.setAttribute("aria-busy", "true");
    location.assign(next);
  });
}

// The paywall: a list prints its rows' titles without links (src/lean/pages/job-rows.tsx); a signed-in Pro member's
// browser asks /api/jobs/links for them and turns each title back into its link. Anyone else's answer is a 401 or
// 402, and the rows stay as they are.
export async function revealJobLinks(root: Document = document): Promise<void> {
  if (readCookie(SESSION_HINT_COOKIE) === null) return;
  const rows = [...root.querySelectorAll<HTMLElement>(".jb [data-j]")];
  const ids = [...new Set(rows.map((row) => row.dataset.j ?? "").filter(Boolean))].slice(0, 100);
  if (ids.length === 0) return;
  const response = await fetch(`/api/jobs/links?${new URLSearchParams({ ids: ids.join(",") })}`, {
    credentials: "same-origin",
  });
  if (!response.ok) return;
  const { links } = (await response.json()) as { links?: Record<string, string> };
  if (!links) return;
  for (const row of rows) {
    const href = links[row.dataset.j ?? ""];
    if (!href || !/^https?:\/\//.test(href)) continue;
    const link = root.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-describedby", "nt");
    link.textContent = row.textContent;
    row.replaceWith(link);
  }
  for (const line of root.querySelectorAll(".jp")) line.remove();
}

// A company page's "Email me new <company> jobs" form loads its own small script only where it is.
function companyAlert(): void {
  const form = document.querySelector<HTMLFormElement>("form[data-ca]");
  if (!form) return;
  import("./company-alert").then(
    ({ wireCompanyAlert }) => wireCompanyAlert(form, track),
    () => {},
  );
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
  run(showPageLoader);
  run(signedInSwap);
  run(() => keepPromo(url));
  run(analytics);
  run(languageHint);
  run(() => tailorButtons());
  run(() => void revealJobLinks().catch(() => {}));
  run(companyAlert);
}
