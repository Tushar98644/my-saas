import { hasSessionHint } from "@/features/account/components/sign-in/session-hint";
import { readItem, readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import type { Beacon, BeaconItem, KeptNotes } from "./beacon";
import { posthogKey } from "./config";
import { DAY_KEY, NOTES_KEY, VISITOR_KEY } from "./keys";
import type { ClientEvent, ClientEventProps, EventArgs } from "./events";
import { dashboardSection, emailLanding, TRAFFIC_UTM_KEYS, withoutUtm } from "./landing";
import { trackingRefused } from "./privacy";

// No SDK: a small first-party beacon, which the server forwards to PostHog. Each one is a server call, so what a visitor
// saw goes in a single one when the page is hidden; only what can't wait (enqueue's `now`) goes before.

const ENDPOINT = "/api/activity";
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

type Note = { item: BeaconItem; at: number };
let queue: Note[] = [];
// Moving to another page of ours, the notes go along in the tab and that page sends them with its own: one call a visit,
// not one a page. The tab closed or hidden sends what is there.
const CARRIED_KEY = "otto:notes";
// A click on a link of ours and the page's end this close together are one move.
const MOVE_MS = 10_000;
let move: { click: MouseEvent; at: number } | null = null;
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
  if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([text], { type }))) {
    // The server links whoever is signed in to this visitor; nobody is left to read that it did.
    if (hasSessionHint()) markLinked(visitorId);
    return;
  }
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

const itemsAt = (now: number): BeaconItem[] =>
  queue.slice(0, MAX_ITEMS).map(({ item, at }) => ({ ...item, age: Math.max(now - at, 0) }));

export function flushBeacon(leaving = false): void {
  scheduled = false;
  urgent = false;
  const [first] = queue;
  if (!first) return;
  const now = Date.now();
  const items = itemsAt(now);
  queue = [];
  const { id, linked, session } = visitor(first.at, now);
  send({ visitor: id, linked, session, items }, id, leaving);
}

// The one app page of this visit, which POST /api/start counted when it opened: how it was left can wait here for the
// next one (ask-start.ts), so the page costs no call of its own. False when there is more to tell.
function keptForNextStart(): boolean {
  const told = ({ item }: Note) => item.type !== "event" && (item.type !== "view" || item.opened);
  const [first] = queue;
  if (!hasSessionHint() || first?.item.type !== "view" || !queue.every(told)) return false;
  if (readItem(NOTES_KEY) !== null) return false;
  const at = Date.now();
  const { session } = visitor(first.at, at);
  if (!writeJsonItem(NOTES_KEY, { at, session, items: itemsAt(at) } satisfies KeptNotes))
    return false;
  queue = [];
  return true;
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
function onLeave(event: Event): void {
  if (!stayed()) return;
  measureScroll();
  leavePage(Date.now());
  if (pageVitals && Object.keys(pageVitals.metrics).length > 0) {
    enqueue({ type: "vitals", ...pageVitals });
    pageVitals = null;
  }
  // A click the page itself answered (a job's row) goes nowhere.
  const moving =
    event.type === "pagehide" &&
    !!move &&
    !move.click.defaultPrevented &&
    Date.now() - move.at < MOVE_MS;
  move = null;
  // Room for the next page's own notes, or they go now.
  if (moving && !urgent && queue.length <= MAX_ITEMS - 4)
    if (writeJsonItem(CARRIED_KEY, queue, "session")) {
      queue = [];
      return;
    }
  if (!keptForNextStart()) flushBeacon(true);
}

function onHidden(event: Event): void {
  if (document.visibilityState === "hidden") onLeave(event);
}

// Whether this click opens another page of ours in this tab.
function onClick(event: MouseEvent): void {
  const link = (event.target as Element | null)?.closest?.("a");
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.altKey || link.origin !== location.origin || (link.target && link.target !== "_self"))
    return;
  if (link.hasAttribute("download") || (link.pathname === location.pathname && link.hash)) return;
  move = { click: event, at: Date.now() };
}

const isNote = (value: unknown): value is Note =>
  typeof (value as Note | null)?.at === "number" && typeof (value as Note).item?.type === "string";

function takeCarried(): void {
  const carried = readJsonItem(CARRIED_KEY, "session");
  if (!Array.isArray(carried)) return;
  removeItem(CARRIED_KEY, "session");
  queue = [...carried.filter(isNote), ...queue];
  // They were real visits already.
  if (queue.length > 0) someoneIsHere();
}

function enqueue(item: BeaconItem, now = item.type === "event"): void {
  if (!analyticsEnabled()) return;
  queue.push({ item, at: Date.now() });
  urgent ||= now;
  if (!listening) {
    listening = true;
    openedAt = Date.now();
    document.addEventListener("visibilitychange", onHidden);
    document.addEventListener("click", onClick, { capture: true });
    for (const sign of SIGNS_OF_LIFE)
      window.addEventListener(sign, someoneIsHere, { passive: true });
    window.setTimeout(someoneIsHere, STAYED_MS);
    takeCarried();
  }
  // Something done on the page (a button, a download) is a sign of life by itself.
  if (item.type === "event" && now) someoneIsHere();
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

function localDay(now = new Date()): string {
  const two = (part: number) => String(part).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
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
  // What it left for the page after it, when that one never read it.
  takeCarried();
  measureScroll();
}

// Whether POST /api/start counted this page as it opened.
function takeOpened(): boolean {
  const asked = window as Window & { ottoOpened?: string };
  const opened = asked.ottoOpened === asked.location.pathname;
  delete asked.ottoOpened;
  return opened;
}

// Set before the page's own effects run, so the events they send name the right page.
export function setPageRoute(route: string): void {
  currentRoute = route;
}

export function trackPageView(route: string, pathname: string): void {
  if (!analyticsEnabled()) return;
  const now = Date.now();
  leavePage(now);
  // Measured for the page the visitor landed on, not for the ones shown after it.
  if (pageVitals && openPage) {
    enqueue({ type: "vitals", route: pageVitals.route, metrics: { ...pageVitals.metrics } });
    pageVitals = null;
  }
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
  const opened = app && takeOpened();
  const email = app ? takeEmailLanding() : null;
  // The first app page of a day marks it (POST /api/activity), unless POST /api/start has.
  const today = localDay();
  const timeZone = app && !opened && readJsonItem(DAY_KEY) !== today ? deviceTimeZone() : undefined;
  if (timeZone) writeJsonItem(DAY_KEY, today);
  enqueue({
    type: "view",
    route,
    device: deviceType(),
    ...(referrer ? { referrer } : {}),
    ...(utm ? { utm } : {}),
    ...(timeZone ? { timeZone } : {}),
    ...(opened ? { opened } : email ? { email } : {}),
  });
}

// What POST /api/start did for the analytics when it opened the page.
export function noteOpened({ day, identified }: { day: string | null; identified: boolean }): void {
  if (day) writeJsonItem(DAY_KEY, day);
  const known = identified ? knownVisitor() : null;
  if (known) markLinked(known.id);
}

export function track<E extends ClientEvent>(
  event: E,
  ...args: EventArgs<ClientEventProps[E]>
): void {
  const [props] = args;
  // Seeing a page isn't doing something on it: it waits with the view it belongs to.
  const seen = event === "landing_viewed";
  enqueue({ type: "event", event, route: currentRoute, ...(props ? { props } : {}) }, !seen);
}

// `metrics` is filled in as the page is used and read when it is left.
export function sendVitalsOnLeave(route: string, metrics: Vitals): void {
  pageVitals = { route, metrics };
}

// A new visitor id after signing out, so whoever uses this browser next isn't counted as the same person.
export function resetUser(): void {
  memory = null;
  for (const key of [VISITOR_KEY, DAY_KEY, NOTES_KEY]) removeItem(key);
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
