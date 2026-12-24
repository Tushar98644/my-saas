import { DAY, HOUR, type Numbers } from "./config";
import type { Block, Step } from "./rules";

// What to do, from numbers alone. Nothing here asks a service, so the tests replay whole attacks (watch.test.ts).

// ---- Which program a visit comes from.

// The systems people use, as their browsers say it. A program that says one of these may get the human check, which a
// person passes, but is never refused: the rule itself leaves them out (rules.ts).
export const SYSTEMS = ["Windows", "Macintosh", "iPhone", "iPad", "Android", "CrOS"] as const;
export const PEOPLES = SYSTEMS.join("|");

// A program is the fingerprint of its connection (JA4) and one of those systems, never the fingerprint alone, as every
// new Chrome shares one. `system` is "" when it says none of them. What else it calls itself doesn't count: a program can
// say something new in every request. The exception is a browser too old for people (oldBrowsers): there `system` is
// that version.
export type Target =
  { kind: "scraper"; system: string; ja4: string } | { kind: "address"; ip: string };
type Scraper = Extract<Target, { kind: "scraper" }>;
export type Program = Scraper & { count: number };

export const isPeoples = ({ system }: Pick<Scraper, "system">) =>
  (SYSTEMS as readonly string[]).includes(system);

export const sameTarget = (a: Target | null, b: Target): boolean =>
  a?.kind === "address"
    ? b.kind === "address" && a.ip === b.ip
    : a?.kind === "scraper" && b.kind === "scraper" && a.system === b.system && a.ja4 === b.ja4;

// The visits of one fingerprint, and how many of them named each system.
export type Kind = { ja4: string; count: number; by: [system: string, count: number][] };

export const total = (rows: { count: number }[]) => rows.reduce((sum, { count }) => sum + count, 0);

// Every program, the biggest first.
export function programsOf(kinds: Kind[]): Program[] {
  const programs = kinds.flatMap(({ ja4, by }) =>
    ja4 === ""
      ? []
      : by.map(([system, count]) => ({ kind: "scraper", ja4, system, count }) as const),
  );
  return programs.sort((a, b) => b.count - a.count);
}

// The program that makes most of the visits, if one does.
export function mainProgram(kinds: Kind[], n: Numbers): Program | null {
  const [most] = programsOf(kinds);
  return most && most.count >= n.PROGRAM_SHARE * total(kinds) ? most : null;
}

// ---- A browser too old for people.

// Chrome renews itself, so hardly anybody has one of ten versions ago, while a scraper keeps the name it was written with.
// Reckoned from a known day at the slowest pace Chrome has had, never from our visits, where a scraper could say any number.
const CHROME = { version: 160, on: Date.UTC(2026, 11, 24), every: 28 * DAY };
const OLD = 10;
const SAYS_CHROME = /^Mozilla\/5\.0 \([^)]{1,120}\) .{0,60}\bChrome\/(\d{1,4})\./;

export const chromeOf = (says: string): number | null =>
  Number(/\bChrome\/(\d{1,4})\./.exec(says)?.[1] ?? 0) || null;

export type Browser = { says: string; ja4: string; count: number };

// Each by its main version and its fingerprint: the numbers after it, and other words, can be new in every request. People
// with a newer one never meet the rule.
export function oldBrowsers(browsers: Browser[], now: number, least: number): Program[] {
  const newest = CHROME.version + Math.floor((now - CHROME.on) / CHROME.every);
  const found = new Map<string, Program>();
  for (const { says, ja4, count } of browsers) {
    const version = SAYS_CHROME.test(says) ? chromeOf(says) : null;
    if (ja4 === "" || version === null || version > newest - OLD) continue;
    const system = `Chrome/${version}.`;
    const key = `${ja4} ${system}`;
    const before = found.get(key)?.count ?? 0;
    found.set(key, { kind: "scraper", ja4, system, count: before + count });
  }
  return [...found.values()]
    .filter(({ count }) => count >= least)
    .sort((a, b) => b.count - a.count);
}

// Many people read the same few pages most. A scraper asks for page after page, so what counts is how many visits went
// past the 20 most read pages: a share of them could be hidden behind visits to the first page. `one`: those of its
// busiest address. When that one makes most of them, it is the address that has to go, not everybody with its browser.
export type Spread = { all: number; top: number; one: number };
export const readsOn = ({ all, top, one }: Spread, least: number): boolean =>
  all - top >= least && one < all / 2;

// ---- Whether the site is busier than it should be.

// The middle one of the last seven days' hours, for a quarter of an hour. Null in the first day.
export function normalQuarter(hours: [start: number, visits: number][]): number | null {
  if (hours.length < 24) return null;
  const sorted = hours.map(([, visits]) => visits).sort((a, b) => a - b);
  return (sorted[Math.floor(sorted.length / 2)] ?? 0) / 4;
}

const GROWTH_A_DAY = 1.25 ** (1 / 7);

// Asked once a day. What counts as normal grows by a quarter in a week at most, or a slow flood would teach the guard step
// by step that it is normal. Below the floor it doesn't matter.
export function nextNormal(before: number | null, seen: number | null, n: Numbers): number | null {
  if (before === null || seen === null) return seen;
  return Math.min(seen, GROWTH_A_DAY * Math.max(before, n.FLOOR_15MIN / n.TIMES_NORMAL));
}

// `pieces`: the last three five minutes. The newest must still be at half the pace, so that a flood that is over is left.
// The pace of PANIC_HOUR is always loud, whatever the guard has learned.
export function isLoud(pieces: number[], normal: number | null, n: Numbers): boolean {
  const learned =
    normal === null ? 2 * n.FLOOR_15MIN : Math.max(n.FLOOR_15MIN, n.TIMES_NORMAL * normal);
  const least = Math.min(learned, n.PANIC_HOUR / 4);
  return (
    pieces.reduce((sum, piece) => sum + piece, 0) >= least && (pieces.at(-1) ?? 0) >= least / 6
  );
}

// One hour: visits to pages, those of the 20 most read ones, all visits (of the program, if one stands out), and the
// addresses they came from.
export type Pages = { all: number; top: number; first: string; visits: number; addresses: number };
const EACH = 10;

// People who follow a shared link open the same few pages, and only a few times each. Pages must be a fifth of the visits,
// or a scraper that only calls the API would hide behind our normal visitors' pages. Past twice PANIC_HOUR it doesn't
// matter who they are: a person passes the check in seconds. Nor is it a link when they read on through ALL_MINUTE others.
export const isViral = ({ all, top, visits, addresses }: Pages, n: Numbers): boolean =>
  all >= visits / 5 &&
  top >= all / 2 &&
  visits <= EACH * addresses &&
  visits < 2 * n.PANIC_HOUR &&
  all - top < n.ALL_MINUTE * 60;

// ---- The next step.

type Next = Step | "wait" | "passes" | "viral" | "busy" | "everybody";

// `counted`: when the counted visits begin. Only those after the last step was taken say whether it works.
export function nextForProgram(
  program: Program,
  block: Block | undefined,
  counted: number,
  viral: boolean,
): Next {
  if (!block) return viral && isPeoples(program) ? "viral" : "check";
  // Switched off by the owner, or too early to say.
  if (!block.on || counted < block.since) return "wait";
  // In the owner's rule there is no second step.
  return block.step === "refuse" || block.shared || isPeoples(program) ? "passes" : "refuse";
}

// helped: whoever it was for didn't get past it.
export type Everybody = { until: number; renewed: number; over: boolean; helped?: boolean };
const REST = 6 * HOUR;

// Many visits and no one program behind them, or no rule left for it.
export function nextForNobody(
  inHour: number,
  viral: boolean,
  check: Everybody | null,
  now: number,
  n: Numbers,
): Next {
  if (viral) return "viral";
  if (inHour < n.PANIC_HOUR) return "busy";
  // One that didn't help isn't tried again at once. One that did is: a flood that waits for its end finds the next.
  return check && !check.helped && now < check.until + REST ? "wait" : "everybody";
}

// At the end of the hour: it goes on while it stops a flood, and more visits than it lets through.
export function nextForCheck(
  { checked, passed }: { checked: number; passed: number },
  loud: boolean,
  // The visits an hour at the pace of its last minutes: one that was stopped since had passed before.
  pace: number,
  n: Numbers,
): "renew" | "ended" | "passes" {
  // A quarter of the pace that brings the check: other bots alone are fewer.
  const flood = (n.ALL_MINUTE * 60) / 4;
  if (checked > passed) return checked >= flood ? "renew" : "ended";
  return loud || pace >= flood ? "passes" : "ended";
}

type Address = { ip: string; bot: string; count: number };

export function busyAddresses(addresses: Address[], n: Numbers): Address[] {
  const bots = new Set(addresses.flatMap(({ ip, bot }) => (bot === "" ? [] : [ip])));
  return addresses.filter(({ ip, count }) => ip !== "" && !bots.has(ip) && count >= n.ADDRESS_DAY);
}

export const kept = <T>(entries: [start: number, value: T][], now: number, days: number) =>
  entries.filter(([start]) => start > now - days * DAY);
