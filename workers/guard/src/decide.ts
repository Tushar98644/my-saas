import { DAY, HOUR, type Numbers } from "./config";
import type { Block, Step } from "./rules";

// A program naming one of these may get the human check but is never refused: people use them.
export const SYSTEMS = ["Windows", "Macintosh", "iPhone", "iPad", "Android", "CrOS"] as const;
export const PEOPLES = SYSTEMS.join("|");

// Never the fingerprint (JA4) alone, as every new Chrome shares one: the system goes with it.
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

export type Kind = { ja4: string; count: number; by: [system: string, count: number][] };

export const total = (rows: { count: number }[]) => rows.reduce((sum, { count }) => sum + count, 0);

export function programsOf(kinds: Kind[]): Program[] {
  const programs = kinds.flatMap(({ ja4, by }) =>
    ja4 === ""
      ? []
      : by.map(([system, count]) => ({ kind: "scraper", ja4, system, count }) as const),
  );
  return programs.sort((a, b) => b.count - a.count);
}

export function mainProgram(kinds: Kind[], n: Numbers): Program | null {
  const [most] = programsOf(kinds);
  return most && most.count >= n.PROGRAM_SHARE * total(kinds) ? most : null;
}

// Reckoned from a known day, never from our visits, where a scraper could say any number.
const CHROME = { version: 160, on: Date.UTC(2026, 11, 24), every: 28 * DAY };
const OLD = 10;
const SAYS_CHROME = /^Mozilla\/5\.0 \([^)]{1,120}\) .{0,60}\bChrome\/(\d{1,4})\./;

export const chromeOf = (says: string): number | null =>
  Number(/\bChrome\/(\d{1,4})\./.exec(says)?.[1] ?? 0) || null;

export type Browser = { says: string; ja4: string; count: number };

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

// Counts visits past the 20 most read pages: a share could be hidden behind the first page.
export type Spread = { all: number; top: number; one: number };
export const readsOn = ({ all, top, one }: Spread, least: number): boolean =>
  all - top >= least && one < all / 2;

export function normalQuarter(hours: [start: number, visits: number][]): number | null {
  if (hours.length < 24) return null;
  const sorted = hours.map(([, visits]) => visits).sort((a, b) => a - b);
  return (sorted[Math.floor(sorted.length / 2)] ?? 0) / 4;
}

const GROWTH_A_DAY = 1.25 ** (1 / 7);

// Normal grows a quarter a week at most, or a slow flood would teach the guard it is normal.
export function nextNormal(before: number | null, seen: number | null, n: Numbers): number | null {
  if (before === null || seen === null) return seen;
  return Math.min(seen, GROWTH_A_DAY * Math.max(before, n.FLOOR_15MIN / n.TIMES_NORMAL));
}

// The newest piece must still be at half the pace, so that a flood that is over is left alone.
export function isLoud(pieces: number[], normal: number | null, n: Numbers): boolean {
  const learned =
    normal === null ? 2 * n.FLOOR_15MIN : Math.max(n.FLOOR_15MIN, n.TIMES_NORMAL * normal);
  const least = Math.min(learned, n.PANIC_HOUR / 4);
  return (
    pieces.reduce((sum, piece) => sum + piece, 0) >= least && (pieces.at(-1) ?? 0) >= least / 6
  );
}

export type Pages = { all: number; top: number; first: string; visits: number; addresses: number };
const EACH = 10;

// Pages must be a fifth of the visits, or an API scraper would hide behind normal visitors.
export const isViral = ({ all, top, visits, addresses }: Pages, n: Numbers): boolean =>
  all >= visits / 5 &&
  top >= all / 2 &&
  visits <= EACH * addresses &&
  visits < 2 * n.PANIC_HOUR &&
  all - top < n.ALL_MINUTE * 60;

type Next = Step | "wait" | "passes" | "viral" | "busy" | "everybody";

// Only the visits counted after the last step say whether it works.
export function nextForProgram(
  program: Program,
  block: Block | undefined,
  counted: number,
  viral: boolean,
): Next {
  if (!block) return viral && isPeoples(program) ? "viral" : "check";
  if (!block.on || counted < block.since) return "wait";
  return block.step === "refuse" || block.shared || isPeoples(program) ? "passes" : "refuse";
}

export type Everybody = { until: number; renewed: number; over: boolean; helped?: boolean };
const REST = 6 * HOUR;

export function nextForNobody(
  inHour: number,
  viral: boolean,
  check: Everybody | null,
  now: number,
  n: Numbers,
): Next {
  if (viral) return "viral";
  if (inHour < n.PANIC_HOUR) return "busy";
  return check && !check.helped && now < check.until + REST ? "wait" : "everybody";
}

export function nextForCheck(
  { checked, passed }: { checked: number; passed: number },
  loud: boolean,
  pace: number,
  n: Numbers,
): "renew" | "ended" | "passes" {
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
