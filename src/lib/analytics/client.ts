import { hasSessionHint } from "@/features/account/components/sign-in/session-hint";
import { readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import type { Beacon, BeaconItem } from "./beacon";
import { posthogKey } from "./config";
import type { ClientEvent, ClientEventProps, EventArgs } from "./events";
import { dashboardSection, emailLanding, TRAFFIC_UTM_KEYS, withoutUtm } from "./landing";
import { trackingRefused } from "./privacy";

// No SDK: a small first-party beacon, which the server forwards to PostHog. Each one is a server call, so what a visitor
// saw goes in a single one when the page is hidden; only what can't wait (enqueue's `now`) goes before.

const ENDPOINT = "/api/activity";
const VISITOR_KEY = "otto:visitor";
const SESSION_IDLE_MS = 30 * 60_000;
const MAX_ITEMS = 20;
// A visit counts once someone does something, or keeps the page open this long. Scripts that only load pages do
// neither, and each note costs a server call.
const STAYED_MS = 5_000;
const SIGNS_OF_LIFE = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;

type Visitor = { id: string; linked: boolean; session: string; seenAt: number };
type Scroll = {
  lastY: number;
  maxY: number;
  maxHeight: number;
  lastContent: number;
  maxContent: number;
  contentHeight: number;
};
type Vitals = Partial<Record<string, number>>;
type OpenPage = { route: string; start: number; left: boolean; scroll?: Scroll };

let queue: { item: BeaconItem; at: number }[] = [];
let urgent = false;
let scheduled = false;
let listening = false;
let firstView = true;
let currentRoute = "/";
let openPage: OpenPage | null = null;
let pageVitals: { route: string; metrics: Vitals } | null = null;
let watchingLeave = false;
let scrollQueued = false;
let someone = false;
let openedAt: number | null = null;
// Kept here as well, so a browser that blocks storage still has one id for the whole visit.
let memory: Visitor | null = null;

export function analyticsEnabled(): boolean {
  if (typeof window === "undefined" || !posthogKey()) return false;
  // A browser run by a script (Playwright, Puppeteer, Selenium) says so here, whatever its user agent.
  if (window.navigator.webdriver === true) return false;
  const legacyDnt = (window as Window & { doNotTrack?: string | null }).doNotTrack;
  return !trackingRefused(window.navigator, legacyDnt);
}

// Time-ordered, as PostHog expects of session ids; random enough for a visitor id too.
function uuidv7(now: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let time = now;
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = time % 256;
    time = Math.floor(time / 256);
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function isVisitor(value: unknown): value is Visitor {
  if (typeof value !== "object" || value === null) return false;
  const visitor = value as Partial<Visitor>;
  return (
    typeof visitor.id === "string" &&
    typeof visitor.linked === "boolean" &&
    typeof visitor.session === "string" &&
    typeof visitor.seenAt === "number"
  );
}

function knownVisitor(): Visitor | null {
  const stored = readJsonItem(VISITOR_KEY);
  return isVisitor(stored) ? stored : memory;
}

// `began`: when the first thing being sent happened, which decides whether it is still the last visit.
function visitor(began: number, now: number): Visitor {
  const known = knownVisitor();
  const next: Visitor = known
    ? {
        ...known,
        session: began - known.seenAt > SESSION_IDLE_MS ? uuidv7(began) : known.session,
        seenAt: now,
      }
    : { id: uuidv7(began), linked: false, session: uuidv7(began), seenAt: now };
  memory = next;
  writeJsonItem(VISITOR_KEY, next);
  return next;
}

function markLinked(id: string): void {
  const stored = readJsonItem(VISITOR_KEY);
  if (isVisitor(stored) && stored.id === id)
    writeJsonItem(VISITOR_KEY, { ...stored, linked: true });
  if (memory?.id === id) memory = { ...memory, linked: true };
}

function whenIdle(run: () => void): void {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(run, { timeout: 4_000 });
  } else {
    window.setTimeout(run, 1_500);
  }
}

// Straight to fetch, not lib/api/client: a note like this must not drop the layout's seeded answers. A page on its way
// out uses sendBeacon, which outlives it everywhere but gives no answer to read.
function send(body: Beacon, visitorId: string, leaving: boolean): void {
  const text = JSON.stringify(body);
  const type = "application/json";
  if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([text], { type }))) return;
  fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": type },
    body: text,
    credentials: "same-origin",
    keepalive: true,
  })
    .then((response) => (response.ok ? response.json() : null))
    .then((answer: { identified?: boolean } | null) => {
      if (answer?.identified) markLinked(visitorId);
    })
    .catch(() => {});
}

export function flushBeacon(leaving = false): void {
  scheduled = false;
  urgent = false;
  const [first] = queue;
  if (!first) return;
  const now = Date.now();
  const items = queue
    .slice(0, MAX_ITEMS)
    .map(({ item, at }) => ({ ...item, age: Math.max(now - at, 0) }));
  queue = [];
  const { id, linked, session } = visitor(first.at, now);
  send({ visitor: id, linked, session, items }, id, leaving);
}

function scheduleFlush(): void {
  if (scheduled || !urgent) return;
  scheduled = true;
  whenIdle(() => flushBeacon());
}

function someoneIsHere(): void {
  if (someone) return;
  someone = true;
  for (const sign of SIGNS_OF_LIFE) window.removeEventListener(sign, someoneIsHere);
  scheduleFlush();
}

const stayed = () => someone || (openedAt !== null && Date.now() - openedAt >= STAYED_MS);

// The first time the page is hidden there may be no later: a real visit's page, how long and how far it was read and
// its vitals, all in one call. A link away fires pagehide and then visibilitychange, a switch of tabs only the second;
// whichever is first sends it, and the other finds nothing left.
function onLeave(): void {
  if (!stayed()) return;
  measureScroll();
  leavePage(Date.now());
  if (pageVitals && Object.keys(pageVitals.metrics).length > 0) {
    enqueue({ type: "vitals", ...pageVitals });
    pageVitals = null;
  }
  flushBeacon(true);
}

function onHidden(): void {
  if (document.visibilityState === "hidden") onLeave();
}

function enqueue(item: BeaconItem, now = item.type === "event"): void {
  if (!analyticsEnabled()) return;
  queue.push({ item, at: Date.now() });
  urgent ||= now;
  if (!listening) {
    listening = true;
    openedAt = Date.now();
    document.addEventListener("visibilitychange", onHidden);
    for (const sign of SIGNS_OF_LIFE)
      window.addEventListener(sign, someoneIsHere, { passive: true });
    window.setTimeout(someoneIsHere, STAYED_MS);
  }
  // Something done on the page (a button, a download) is a sign of life by itself.
  if (item.type === "event") someoneIsHere();
  if (!someone) return;
  if (queue.length >= MAX_ITEMS) flushBeacon();
  else scheduleFlush();
}

function deviceType(): "Mobile" | "Tablet" | "Desktop" {
  if (!window.matchMedia?.("(pointer: coarse)").matches) return "Desktop";
  return Math.min(window.screen.width, window.screen.height) < 600 ? "Mobile" : "Tablet";
}

// The other site's name only, and only for the page the visitor arrived on.
function referrerDomain(): string | undefined {
  try {
    const host = new URL(document.referrer).hostname;
    return host && host !== window.location.hostname ? host : undefined;
  } catch {
    return undefined;
  }
}

function utmTags(search: string): Record<string, string> | undefined {
  const params = new URLSearchParams(search);
  const tags: Record<string, string> = {};
  for (const key of TRAFFIC_UTM_KEYS) {
    const value = params.get(key)?.slice(0, 100);
    if (value) tags[key] = value;
  }
  return Object.keys(tags).length ? tags : undefined;
}

function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

// Read once, then taken off the address, so a reload or a copied link never counts the click again.
function takeEmailLanding() {
  const landing = emailLanding(window.location.search);
  if (landing)
    window.history.replaceState(window.history.state, "", withoutUtm(window.location.href));
  return landing;
}

const pixels = (value: number) => Math.min(Math.max(Math.ceil(value), 0), 10_000_000);

// How far down the open page has been read, measured the way posthog-js does.
function measureScroll(): void {
  const full = document.documentElement?.scrollHeight;
  if (!openPage || openPage.left || !full) return;
  const view = window.innerHeight;
  const y = pixels(window.scrollY);
  const was = openPage.scroll;
  openPage.scroll = {
    lastY: y,
    maxY: Math.max(was?.maxY ?? 0, y),
    maxHeight: Math.max(was?.maxHeight ?? 0, pixels(full - view)),
    lastContent: pixels(y + view),
    maxContent: Math.max(was?.maxContent ?? 0, pixels(y + view)),
    contentHeight: Math.max(was?.contentHeight ?? 0, pixels(full)),
  };
}

function nextFrame(run: () => void): void {
  if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(run);
  else run();
}

function onScroll(): void {
  if (scrollQueued) return;
  scrollQueued = true;
  nextFrame(() => {
    scrollQueued = false;
    measureScroll();
  });
}

// Once per page, on moving to the next one or the first time it is hidden.
function leavePage(now: number): void {
  if (!openPage || openPage.left) return;
  openPage.left = true;
  const seconds = Math.min(Math.max(Math.round((now - openPage.start) / 1000), 0), 86_400);
  const { scroll } = openPage;
  enqueue({ type: "leave", route: openPage.route, seconds, ...(scroll ? { scroll } : {}) });
}

// Back from the browser's page cache: the same page, open again.
function onPageShow(event: PageTransitionEvent): void {
  if (!event.persisted || !openPage) return;
  openPage = { route: openPage.route, start: Date.now(), left: false };
  measureScroll();
}

// Set before the page's own effects run, so the events they send name the right page.
export function setPageRoute(route: string): void {
  currentRoute = route;
}

export function trackPageView(route: string, pathname: string): void {
  if (!analyticsEnabled()) return;
  const now = Date.now();
  leavePage(now);
  openPage = { route, start: now, left: false };
  if (!watchingLeave) {
    watchingLeave = true;
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  // What shows before any scrolling counts as read too.
  nextFrame(measureScroll);
  const referrer = firstView ? referrerDomain() : undefined;
  firstView = false;
  const utm = utmTags(window.location.search);
  const app = dashboardSection(pathname) !== null;
  const email = app ? takeEmailLanding() : null;
  // The app's own days in use are written from its views, and a visitor who signed in is linked by the answer to one.
  const cannotWait = app || (hasSessionHint() && !knownVisitor()?.linked);
  enqueue(
    {
      type: "view",
      route,
      device: deviceType(),
      ...(referrer ? { referrer } : {}),
      ...(utm ? { utm } : {}),
      ...(app ? { timeZone: deviceTimeZone() } : {}),
      ...(email ? { email } : {}),
    },
    cannotWait,
  );
}

export function track<E extends ClientEvent>(
  event: E,
  ...args: EventArgs<ClientEventProps[E]>
): void {
  const [props] = args;
  enqueue({ type: "event", event, route: currentRoute, ...(props ? { props } : {}) });
}

// `metrics` is filled in as the page is used and read when it is left.
export function sendVitalsOnLeave(route: string, metrics: Vitals): void {
  pageVitals = { route, metrics };
}

// A new visitor id after signing out, so whoever uses this browser next isn't counted as the same person.
export function resetUser(): void {
  memory = null;
  removeItem(VISITOR_KEY);
}

export function resetAnalyticsForTests(): void {
  queue = [];
  urgent = false;
  scheduled = false;
  pageVitals = null;
  listening = false;
  firstView = true;
  currentRoute = "/";
  memory = null;
  openPage = null;
  watchingLeave = false;
  scrollQueued = false;
  someone = false;
  openedAt = null;
}
