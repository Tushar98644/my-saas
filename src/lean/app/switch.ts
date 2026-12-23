// Moves between light pages inside one document (docs/light-pages.md "Switching"): a click takes the next page's HTML,
// from memory when it is there, and puts its styles, body and script in place of this one's. Scripts, fonts, the account
// and the answers already asked stay. Anything that can't be done here is a normal page load, as without this file.
import { PROMO_PARAM } from "@/features/billing/lib/promo-code";
import { inPagePath, LISTED_LINKS, NEVER_AHEAD } from "@/lean/paths";
import { arrived, keep, keptHere } from "@/lib/arrival";
import { readJsonItem, writeJsonItem } from "@/lib/browser-storage";
import { leavingLink } from "@/lib/leaving-link";
import { adopt, tableOf, unmount } from "./client";

type Page = {
  doc: Document;
  script: string;
  // Its sheets, in this document and switched off until the page is shown.
  sheets: Sheet[];
};
type Kept = { page: Promise<Page>; at: number; stop: AbortController };
type Kind = "push" | "replace" | "back";

// The jobs change once a day. As long as a browser may keep the page itself (./route.ts).
const KEPT_MS = 6 * 60 * 60_000;
const KEPT_PAGES = 12;
// For an answer to begin, and then for the rest of it: a slow connection is no reason to ask twice.
const WAIT_MS = { answer: 8_000, rest: 20_000 };
// A mouse this long on a link means it, as the browser's own rule has it. In the top bar one that stands still means it
// sooner: on its way across it rests on nothing. In a menu a finger does after a moment; elsewhere it may only scroll.
const OVER_MS = 200;
const STILL_MS = 65;
const TOUCH_MS = 40;

let shown = { id: "", path: "" };
// The newest click, and the newest page put in: a page stays alive until the next one is there.
let asked = 0;
let turn = 0;

const absolute = (href: string | null) => new URL(href ?? "", location.href).href;

// ---- the pages in memory

const kept = new Map<string, Kept>();
// Every company has the same page: which one is read from the address.
const keyOf = (path: string) => path.replace(/(\/company\/)[^/]+$/, "$1*");

// The sheets of the page on screen, and the ones of every page in memory.
type Sheet = HTMLStyleElement | HTMLLinkElement;
const SHEETS = "style:not([data-faces]), link[data-sheet]";
let current: Sheet[] = [];
const inMemory = new Set<Sheet>();

class OtherRelease extends Error {}
// Set once even a fresh page is another release's: this document is the old one, so every click is a normal load.
let outdated = false;
const renewed = new Set<string>();

async function read(html: string, signal: AbortSignal): Promise<Page> {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const script = doc.querySelector('script[type="module"][src]')?.getAttribute("src");
  const shared = [...doc.querySelectorAll('link[rel="modulepreload"]')].map((link) =>
    absolute(link.getAttribute("href")),
  );
  if (!script || !doc.getElementById("page-data")) throw new Error("not a light page");
  // Another release's page brings a shared script of its own: two can't run in one document.
  if (!shared.includes(new URL(import.meta.url).href)) throw new OtherRelease();
  const texts = await Promise.all(
    [...doc.head.querySelectorAll<Sheet>(SHEETS)].map(async (sheet) => {
      const href = sheet.getAttribute("href");
      if (!href) return sheet.textContent ?? "";
      const answer = await fetch(href, { signal, priority: "high" });
      if (!answer.ok) throw new Error("no such sheet");
      return answer.text();
    }),
  );
  const sheets = texts.map((text) => {
    const mine = document.createElement("style");
    mine.media = "not all";
    mine.textContent = text;
    inMemory.add(mine);
    return mine;
  });
  document.head.append(...sheets);
  return { doc, script: absolute(script), sheets };
}

async function ask(path: string, cache: RequestCache, stop: AbortController): Promise<Page> {
  let timer = window.setTimeout(() => stop.abort(), WAIT_MS.answer);
  try {
    // keepalive: a page asked anew arrives in the browser's own store even when this document is gone by then.
    const keepalive = cache === "reload";
    const answer = await fetch(path, { cache, keepalive, signal: stop.signal, priority: "high" });
    if (!answer.ok || new URL(answer.url).pathname !== path) throw new Error("no such page here");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => stop.abort(), WAIT_MS.rest);
    return await read(await answer.text(), stop.signal);
  } finally {
    window.clearTimeout(timer);
  }
}

function forget(key: string): void {
  const one = kept.get(key);
  kept.delete(key);
  one?.page.then(
    ({ sheets }) => {
      for (const sheet of sheets) {
        inMemory.delete(sheet);
        if (!current.includes(sheet)) sheet.remove();
      }
    },
    () => {},
  );
}

function warm(path: string, cache: RequestCache = "default"): Kept {
  const key = keyOf(path);
  const known = kept.get(key);
  if (known && Date.now() - known.at < KEPT_MS) return known;
  forget(key);
  const stop = new AbortController();
  const one: Kept = { page: ask(path, cache, stop), at: Date.now(), stop };
  kept.set(key, one);
  one.page.catch((error) => {
    if (kept.get(key) === one) kept.delete(key);
    if (!(error instanceof OtherRelease)) return;
    if (cache === "reload") outdated = true;
    // The browser's own store may hold it from before this release: asked anew once, so the next click is quick again.
    else if (!renewed.has(key)) {
      renewed.add(key);
      warm(path, "reload");
    }
  });
  for (const old of kept.keys()) {
    if (kept.size <= KEPT_PAGES) break;
    if (old !== key && old !== keyOf(shown.path)) forget(old);
  }
  return one;
}

// Its script beside it, once someone means to go there.
function askScript({ script }: Page): void {
  if (tableOf(script) || document.querySelector(`link[href="${script}"]`)) return;
  const ahead = document.createElement("link");
  ahead.rel = "modulepreload";
  ahead.href = script;
  document.head.append(ahead);
}

// ---- the steps of the history: each has an id in its state, and the place it was left at

const PLACES_KEY = "otto:places";
const PLACES_KEPT = 50;
const places = new Map<string, number>(
  Object.entries((readJsonItem(PLACES_KEY, "session") ?? {}) as Record<string, number>),
);
let lastY = 0;

const idOf = (state: unknown) => (state as { page?: string } | null)?.page;
const newVisit = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
// A # place opened on a page is one more step of the same visit: "<visit>.<number>".
const visitOf = (id: string) => id.split(".")[0]!;
let steps = 0;

// In the tab's own store too, so Back finds the place after a reload or a normal page load.
function keepPlace(y: number): void {
  places.delete(shown.id);
  places.set(shown.id, y);
  for (const id of places.keys()) {
    if (places.size <= PLACES_KEPT) break;
    places.delete(id);
  }
  writeJsonItem(PLACES_KEY, Object.fromEntries(places), "session");
}

function named(hash: string): HTMLElement | null {
  try {
    return hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  } catch {
    return null;
  }
}

// Where the step was left; at first, the # place in its address, or the top.
function toPlace(id: string): void {
  const y = places.get(id);
  const target = y === undefined ? named(location.hash) : null;
  if (target) target.scrollIntoView({ behavior: "instant" });
  else if (window.scrollY !== (y ?? 0)) window.scrollTo({ top: y ?? 0, behavior: "instant" });
  lastY = window.scrollY;
}

// The boxes of this page that scroll by themselves (the map's list), by the way to them from the body.
type Box = { way: number[]; y: number };
const scrolled = new Set<Element>();
function keepBoxes(): void {
  const boxes = [...scrolled].flatMap((box): Box[] => {
    const way: number[] = [];
    let at: Element | null = box;
    for (; at && at !== document.body; at = at.parentElement)
      way.unshift(at.parentElement ? [...at.parentElement.children].indexOf(at) : 0);
    return at ? [{ way, y: box.scrollTop }] : [];
  });
  scrolled.clear();
  keep("boxes", boxes);
}
function toBoxes(): void {
  for (const { way, y } of (keptHere("boxes") as Box[] | undefined) ?? []) {
    const box = way.reduce<Element | undefined>((at, step) => at?.children[step], document.body);
    if (box) box.scrollTop = y;
  }
}

// A page they come back to may not be as long yet as they left it, its list still on the way: it is held at the place as
// it grows, until they move it themselves.
const MOVES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
const HOLD_MS = 4_000;
let letMove = () => {};
function holdPlace(id: string): void {
  letMove();
  const y = places.get(id);
  if (y === undefined || Math.abs(window.scrollY - y) <= 1) return;
  const stop = new AbortController();
  const growing = new ResizeObserver(() => {
    toPlace(id);
    if (Math.abs(window.scrollY - y) <= 1) letMove();
  });
  const giveUp = window.setTimeout(() => letMove(), HOLD_MS);
  letMove = () => {
    letMove = () => {};
    stop.abort();
    growing.disconnect();
    window.clearTimeout(giveUp);
  };
  for (const move of MOVES)
    window.addEventListener(move, () => letMove(), { passive: true, signal: stop.signal });
  growing.observe(document.body);
}

// They opened a # place on this page: popstate comes before the page moves, and hashchange once the step is the
// history's own, which can't be written to earlier.
let leftAt: number | null = null;
function newStep(): void {
  if (idOf(history.state)) return;
  keepPlace(leftAt ?? lastY);
  leftAt = null;
  shown.id = `${visitOf(shown.id)}.${Date.now().toString(36)}${++steps}`;
  history.replaceState({ ...(history.state as object), page: shown.id }, "");
}

// ---- showing one

const NAMED =
  'meta[name="description"],meta[name="robots"],meta[property],link[rel="canonical"],link[rel="alternate"],script[type="application/ld+json"]';
// What only sharing, translation and the like read: after the page is drawn.
function renameHead(doc: Document): void {
  for (const old of document.head.querySelectorAll(NAMED)) old.remove();
  document.head.append(...[...doc.head.querySelectorAll(NAMED)].map((one) => one.cloneNode(true)));
}

let speaker: HTMLElement | null = null;
function announce(title: string): void {
  if (!speaker) {
    speaker = document.createElement("div");
    speaker.setAttribute("aria-live", "assertive");
    speaker.setAttribute("role", "status");
    speaker.style.cssText =
      "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
  }
  speaker.textContent = "";
  document.body.append(speaker);
  const said = speaker;
  window.setTimeout(() => (said.textContent = title), 100);
}

// As a new document starts: at its top, or at the field that asks for the keyboard.
function focusStart(): void {
  // Unless they are already typing in it.
  if (document.activeElement && document.activeElement !== document.body) return;
  const field = document.body.querySelector<HTMLElement>("[autofocus]");
  if (field) return field.focus({ preventScroll: true });
  document.body.tabIndex = -1;
  document.body.focus({ preventScroll: true });
  document.body.removeAttribute("tabindex");
}

const painted = () =>
  new Promise<void>((done) =>
    requestAnimationFrame(() => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => done();
      port2.postMessage(0);
    }),
  );

const whenIdle = (run: () => void) =>
  typeof requestIdleCallback === "function"
    ? requestIdleCallback(run, { timeout: 2_000 })
    : window.setTimeout(run, 200);

// The printed top bar knows nobody yet: until the page's script is in, the one on screen stays, so nothing in it moves.
function keepBar(was: HTMLElement | null): () => void {
  const printed = document.querySelector("header");
  const same = was && printed && was.className.slice(0, 40) === printed.className.slice(0, 40);
  if (!same || was.querySelector('[aria-expanded="true"]')) return () => {};
  was.className = printed.className;
  const here = printed.querySelector("[aria-current]")?.getAttribute("href");
  for (const link of was.querySelectorAll("a"))
    if (link.getAttribute("href") === here) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  printed.replaceWith(was);
  return () => was.replaceWith(printed);
}

function dress(sheets: Sheet[]): void {
  for (const sheet of sheets) sheet.media = "all";
  for (const sheet of current)
    if (!inMemory.has(sheet)) sheet.remove();
    else if (!sheets.includes(sheet)) sheet.media = "not all";
  current = sheets;
}

// The browser's own rules for fetching ahead (src/lean/prefetch.ts) take a link put under a still mouse for one it rests
// on: they wait until it moves.
function holdRules(): void {
  const rules = document.querySelector<HTMLScriptElement>('script[type="speculationrules"]');
  if (!rules) return;
  rules.remove();
  const again = document.createElement("script");
  again.type = "speculationrules";
  again.text = rules.text;
  window.addEventListener("pointermove", () => document.head.append(again), { once: true });
}

async function show(page: Page, url: URL, kind: Kind): Promise<void> {
  const mine = ++turn;
  letMove();
  // On the way back the browser may already have moved the page.
  keepPlace(kind === "back" ? lastY : window.scrollY);
  keepBoxes();
  const bar = document.querySelector("header")?.cloneNode(true) as HTMLElement | null;
  const id = (kind === "back" && idOf(history.state)) || newVisit();
  // The step they leave keeps its place by this file, not by the browser.
  history.scrollRestoration = "manual";
  if (kind === "push") history.pushState({ page: id }, "", url);
  else history.replaceState({ ...(history.state as object), page: id }, "", url);
  history.scrollRestoration = "manual";
  shown = { id, path: url.pathname };
  arrived(visitOf(id), { back: kind === "back", y: places.get(id) ?? 0 });

  const fragment = document.importNode(page.doc.body, true);
  const data = fragment.querySelector("#page-data")!;
  data.remove();
  document.title = page.doc.title;
  holdRules();
  // Before the styles: taking the pressed link away makes the browser look at the old page's styles once more.
  document.body.replaceChildren(...fragment.childNodes);
  dress(page.sheets);

  // The page before is let go once it is out of sight, so it holds up nothing.
  const letGo = () => {
    unmount();
    history.scrollRestoration = "manual";
  };
  const table = tableOf(page.script);
  // Shown first and started right after; in one go when starting changes what is there: a search in the address, or a
  // page they come back to.
  if (table && (kind === "back" || url.search)) {
    toPlace(id);
    letGo();
  } else {
    // Before anything is measured, so the page is laid out once.
    const printBar = keepBar(bar);
    toPlace(id);
    await painted();
    if (mine !== turn) return;
    letGo();
    if (!table) await import(/* @vite-ignore */ page.script);
    if (mine !== turn) return;
    printBar();
  }
  adopt(tableOf(page.script)!, data.textContent!);
  if (kind === "back") {
    toBoxes();
    holdPlace(id);
  }
  focusStart();
  announce(document.title);
  whenIdle(() => mine === turn && renameHead(page.doc));
}

// ---- going somewhere

function load(url: URL, kind: Kind): void {
  // The address may already be the new page's.
  if (kind === "back" || location.href === url.href) location.reload();
  else if (kind === "replace") location.replace(url);
  else location.assign(url);
}

// The page a click is waiting for, while this one is still on screen.
let waiting: { stop: AbortController } | null = null;

// Back before it came, or a click on a link the browser follows: the page asked for is no longer wanted.
function stay(): void {
  if (!waiting) return;
  asked++;
  waiting.stop.abort();
  waiting = null;
}

async function go(url: URL, kind: Kind): Promise<void> {
  const mine = ++asked;
  const { page: coming, stop } = warm(url.pathname);
  waiting = { stop };
  try {
    const page = await coming;
    if (mine !== asked) return;
    waiting = null;
    askScript(page);
    await show(page, url, kind);
  } catch (error) {
    if (mine !== asked) return;
    console.warn("switch: normal load", error);
    load(url, kind);
  }
}

// The address of a page that can be shown here, in this page's language.
function inPage(href: string): URL | null {
  const url = new URL(href, location.href);
  if (outdated || url.origin !== location.origin) return null;
  if (!inPagePath(url.pathname, document.documentElement.lang)) return null;
  // A promo link's code is kept by the server on the way (src/proxy.ts).
  return url.searchParams.has(PROMO_PARAM) ? null : url;
}

export function startSwitching(): void {
  if (!inPage(location.href) || !document.getElementById("page-data")) return;
  current = [...document.head.querySelectorAll<Sheet>(SHEETS)];
  const id = idOf(history.state);
  shown = { id: id ?? newVisit(), path: location.pathname };
  if (!id) history.replaceState({ ...(history.state as object), page: shown.id }, "");
  arrived(visitOf(shown.id));
  lastY = window.scrollY;
  // Loaded anew on the way back, or reloaded: the browser finds the place itself, unless the step was left in this way.
  if (places.get(shown.id) && !lastY) {
    toPlace(shown.id);
    holdPlace(shown.id);
  }

  // For the router of these pages (./shims/next.ts).
  Object.assign(globalThis, {
    lightGo: (href: string, kind: Kind) => {
      const url = inPage(href);
      const here = url !== null && url.pathname !== shown.path;
      if (here) void go(url, kind);
      else stay();
      return here;
    },
  });
  window.addEventListener("click", (event) => {
    const link = leavingLink(event);
    if (!link) return;
    const url = inPage(link.href);
    // The same page with another search starts over, as a page load does.
    if (!url || url.pathname === shown.path) return stay();
    event.preventDefault();
    void go(url, "push");
  });

  // Before the page's own listeners: a step to another page is none of theirs.
  window.addEventListener(
    "popstate",
    (event) => {
      const id = idOf(event.state);
      if (location.pathname === shown.path) {
        stay();
        if (!id) return void (leftAt = lastY);
        // A job opened or closed.
        if (id === shown.id) return;
        if (visitOf(id) === visitOf(shown.id)) {
          keepPlace(window.scrollY);
          shown.id = id;
          return toPlace(id);
        }
      }
      event.stopImmediatePropagation();
      const url = inPage(location.href);
      if (url) void go(url, "back");
      else location.reload();
    },
    true,
  );
  window.addEventListener("hashchange", newStep);
  window.addEventListener(
    "scroll",
    ({ target }) => {
      if (target instanceof Element) scrolled.add(target);
      else lastY = window.scrollY;
    },
    { capture: true, passive: true },
  );
  // A page that is left for good comes back at its place by the browser's own memory.
  window.addEventListener("pagehide", () => {
    keepPlace(window.scrollY);
    history.scrollRestoration = "auto";
  });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    stay();
    history.scrollRestoration = "manual";
  });
  askAhead();
}

// Ahead of the click: while a mouse rests on the link, or a finger or a button is down on it.
function askAhead(): void {
  let timer = 0;
  let over: HTMLAnchorElement | null = null;
  // While a mouse is on its way over a link of the top bar: the latest moment to ask for its page.
  let latest = 0;
  const linkOf = ({ target }: Event) =>
    target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  const letBe = () => {
    window.clearTimeout(timer);
    latest = 0;
  };
  const start = () => {
    letBe();
    const url = over && inPage(over.href);
    if (url) void warm(url.pathname).page.then(askScript, () => {});
  };
  const askIn = (ms: number) => {
    window.clearTimeout(timer);
    if (ms > 0) timer = window.setTimeout(start, ms);
    else start();
  };
  // Whether its page can be asked for at all.
  const on = (link: HTMLAnchorElement | null): boolean => {
    letBe();
    over = link;
    if (!link || link.target || link.hasAttribute("download") || link.matches(NEVER_AHEAD))
      return false;
    const url = inPage(link.href);
    return url !== null && url.pathname !== shown.path;
  };

  // Where the mouse last was: a page put under a still one asks for nothing.
  let still = "";
  const moved = ({ clientX, clientY }: PointerEvent) => {
    const was = still;
    still = `${clientX},${clientY}`;
    return still !== was;
  };

  window.addEventListener("pointerover", (event) => {
    const link = linkOf(event);
    if (event.pointerType === "touch" || !moved(event) || link === over) return;
    if (!on(link) || link!.matches(LISTED_LINKS)) return;
    if (link!.closest("header")) latest = performance.now() + OVER_MS;
    askIn(latest ? STILL_MS : OVER_MS);
  });
  window.addEventListener(
    "pointermove",
    () => {
      if (latest) askIn(Math.min(STILL_MS, latest - performance.now()));
    },
    { passive: true },
  );
  window.addEventListener(
    "pointerdown",
    (event) => {
      moved(event);
      const link = linkOf(event);
      if (event.pointerType === "touch") {
        if (link?.closest("header, dialog") && on(link)) askIn(TOUCH_MS);
      } else if (event.button === 0 && on(link)) askIn(0);
    },
    true,
  );
  window.addEventListener("pointercancel", letBe);
}
