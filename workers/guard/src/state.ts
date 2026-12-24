import { DAY, HOUR, type Env } from "./config";
import type { Everybody, Target } from "./decide";

// Holds a visitor's address only while it is refused, or in an email that isn't sent yet.
export type State = {
  lastRun: number;
  pieces: [start: number, passed: number][];
  hours: [start: number, passed: number][];
  loudAt: number;
  normal: number | null;
  late: number;
  days: [start: number, passed: number][];
  addressHour: number;
  browserHour: number;
  programHour: number;
  usageHour: number;
  // In milliseconds: the last day's hours, and the last thirty days.
  cpuHours: [start: number, ms: number][];
  cpuDays: [start: number, ms: number][];
  refused: { target: Target; until: number }[];
  everybody: Everybody | null;
  failed: number;
  waitUntil: number;
  tried: boolean;
  told: Record<string, number>;
  news: News[];
  outbox: Mail[];
  stuck: number;
  notes: string[];
  daily: string;
  rulesOn: string[];
  aiSpent: number | null;
  emails: (Quota & { at: number }) | null;
};

export type Quota = { month: number | null; day: number | null };
export type Mail = { key: string; subject: string; lines: string[]; table?: string[][] };
export type News = { at: number; subject: string; lines: string[] };

const FRESH: State = {
  lastRun: 0,
  pieces: [],
  hours: [],
  loudAt: 0,
  normal: null,
  late: 0,
  days: [],
  addressHour: 0,
  browserHour: 0,
  programHour: 0,
  usageHour: 0,
  cpuHours: [],
  cpuDays: [],
  refused: [],
  everybody: null,
  failed: 0,
  waitUntil: 0,
  tried: false,
  told: {},
  news: [],
  outbox: [],
  stuck: 0,
  notes: [],
  daily: "",
  rulesOn: [],
  aiSpent: null,
  emails: null,
};

const KEY = "state";

export async function loadState({ GUARD }: Env): Promise<State> {
  const saved = await GUARD.get(KEY);
  try {
    return { ...structuredClone(FRESH), ...(JSON.parse(saved ?? "{}") as Partial<State>) };
  } catch {
    return structuredClone(FRESH);
  }
}

// Cloudflare takes one write a second for one value, so a refused one is tried again a little later.
export async function saveState({ GUARD }: Env, state: State): Promise<void> {
  const save = () => GUARD.put(KEY, JSON.stringify(state));
  await save().catch(async () => {
    await new Promise<void>((resolve) => setTimeout(() => resolve(), 1_100));
    await save();
  });
}

const QUIET = 6 * HOUR;

export function tell(
  state: State,
  now: number,
  kind: string,
  { subject, lines }: Omit<News, "at">,
  quiet = QUIET,
): void {
  if (now - (state.told[kind] ?? 0) < quiet) return;
  const recent = Object.entries(state.told).filter(([, at]) => now - at < DAY);
  state.told = { ...Object.fromEntries(recent), [kind]: now };
  state.news = [...state.news, { at: now, subject, lines }].slice(-20);
}

export function note(state: State, text: string): void {
  state.notes = [...state.notes, text].slice(-30);
}
