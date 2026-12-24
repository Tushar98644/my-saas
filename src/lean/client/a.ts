import { loginHref } from "@/features/account/components/sign-in/next-path";
import {
  KEPT_ME_KEY,
  SESSION_HINT_COOKIE,
  sessionHintOf,
} from "@/features/account/components/sign-in/session-hint";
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
} from "@/features/billing/lib/promo-code";
import { JOB_MATCH_PARAM } from "@/content/paths";
import { watchKeys } from "@/lib/watch-keys";

type HintCopy = { text: string; link: string; dismiss: string };

declare const __LEAN_HINTS__: Record<string, HintCopy>;

// The same key as language-hint.tsx, so a hint dismissed on any page stays dismissed.
const HINT_DISMISSED_KEY = "otto_language_hint";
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

type Reader = { id: string; email: string; plan: string };

function keptReader(hint: string): Reader | null {
  const kept = localStorage.getItem(KEPT_ME_KEY);
  const user = kept ? (JSON.parse(kept) as { me?: { user?: Reader } }).me?.user : undefined;
  return user?.email && sessionHintOf(user.id) === hint ? user : null;
}

function link(href: string, text: string, className = ""): HTMLAnchorElement {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = text;
  a.className = className;
  return a;
}

// The same bar as on the job pages.
function memberBar({ email, plan }: Reader): boolean {
  const bar = document.getElementById("mn");
  const [myJobs, resumes, getPro, saved, account] = bar?.dataset.m?.split("|") ?? [];
  const jobs = bar?.querySelector<HTMLAnchorElement>("nav a");
  const pricing = bar?.querySelector<HTMLAnchorElement>(":scope > div > a");
  if (!myJobs || !resumes || !getPro || !saved || !account || !jobs || !pricing) return false;
  const me = link(ROUTES.dashboardAccount, email.charAt(0).toUpperCase(), "ac");
  me.setAttribute("aria-label", account + email);
  pricing.parentElement?.replaceChildren(
    plan === "free" ? link(pricing.href, getPro, "b p") : link(`${jobs.href}?saved=1`, saved, "sd"),
    me,
  );
  jobs.after(link(ROUTES.dashboardApplications, myJobs), link(ROUTES.dashboardResumes, resumes));
  return true;
}

function signedInSwap(): void {
  const hint = readCookie(SESSION_HINT_COOKIE);
  if (hint === null) return;
  const reader = keptReader(hint);
  if (reader && memberBar(reader)) return;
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

function analytics(): void {
  const route = document.body.dataset.r ?? location.pathname;
  setPageRoute(route);
  if (!analyticsEnabled()) return;
  trackPageView(route, location.pathname);
  startVitals(route);
}

export function tailorHref(job: string, signedIn: boolean, login: string = ROUTES.login): string {
  const studio = `${ROUTES.studio}?${new URLSearchParams({ job })}`;
  return signedIn ? studio : `${login}${loginHref(studio).slice(ROUTES.login.length)}`;
}

export function matchHref(job: string, check: string): string {
  return `${check}?${new URLSearchParams({ [JOB_MATCH_PARAM]: job })}`;
}

export function jobsTailorHref(
  id: string,
  signedIn: boolean,
  login: string = ROUTES.login,
): string {
  const jobs = `${ROUTES.dashboardJobs}?${new URLSearchParams({ tailor: id })}`;
  return signedIn ? jobs : `${login}${loginHref(jobs).slice(ROUTES.login.length)}`;
}

const postOf = (row: Element) => row.querySelector<HTMLAnchorElement>(":scope > a:not([data-j])");

// data-c the slug, data-l sign-in, data-m the match check, data-s and data-t the labels.
export function tailorButtons(root: Document = document): void {
  const page = root.querySelector<HTMLElement>(".co[data-c]");
  if (!page) return;
  const company = (page.dataset.c ?? "").slice(0, 40);
  const { m: check, s: matchLabel, t: label } = page.dataset;
  if (label) {
    for (const row of page.querySelectorAll(".jb li")) {
      const p = root.createElement("p");
      p.className = "ja";
      const job = postOf(row);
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
    const job = row && postOf(row)?.href;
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

export function countProPresses(root: Document = document): void {
  const place = root.querySelector(".co[data-c]") ? "company" : "list";
  root.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('.jp a[href*="?pro="]')) track("apply_link_wanted", { place });
  });
}

// Only Pro gets links from /api/jobs/links; a 401 or 402 leaves the rows as they are.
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
  run(watchKeys);
  run(menu);
  run(signedInSwap);
  run(() => keepPromo(url));
  run(analytics);
  run(languageHint);
  run(() => tailorButtons());
  run(() => countProPresses());
  run(() => void revealJobLinks().catch(() => {}));
  run(companyAlert);
}
