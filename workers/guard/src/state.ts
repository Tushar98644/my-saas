import { DAY, HOUR, type Env } from "./config";
import type { Everybody, Target } from "./decide";

// One value, written once a run, and once more after an email has gone. It holds numbers and names of rules. A visitor's
// address stands in it only while it is refused (`refused`), or inside an email that could not be sent yet.
export type State = {
  lastRun: number;
  // What reached the site: the last five-minute pieces, and the last seven days' hours but for the loud ones.
  pieces: [start: number, passed: number][];
  hours: [start: number, passed: number][];
  loudAt: number;
  // A normal quarter of an hour, as the guard has learned it so far (nextNormal).
  normal: number | null;
  // The most five minutes that Vercel's count was behind since the last morning.
  late: number;
  days: [start: number, passed: number][];
  addressHour: number;
  browserHour: number;
  programHour: number;
  usageHour: number;
  // Milliseconds of our server's work: the last day's hours, and the last thirty days.
  cpuHours: [start: number, ms: number][];
  cpuDays: [start: number, ms: number][];
  // Who is refused in the owner's rule. One that is gone from there before its end was let go by the owner.
  refused: { target: Target; until: number }[];
  everybody: Everybody | null;
  failed: number;
  waitUntil: number;
  tried: boolean;
  told: Record<string, number>;
  outbox: Mail[];
  // Runs in a row that left an email behind.
  stuck: number;
  notes: string[];
  morning: string;
  rulesOn: string[];
  aiSpent: number | null;
  emails: (Quota & { at: number }) | null;
};

// What Resend says beside an email it has taken: how many went out this month and, on its free plan, this day.
export type Quota = { month: number | null; day: number | null };
export type Mail = { key: string; subject: string; lines: string[]; table?: string[][] };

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
  outbox: [],
  stuck: 0,
  notes: [],
  morning: "",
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

// One email of a kind in six hours, also when the guard forgets that it sent one: the key stays the same, and Resend sends
// the same key once in 24 hours. What the guard did is in the morning's email as well (note).
export function tell(
  state: State,
  now: number,
  kind: string,
  mail: Omit<Mail, "key">,
  quiet = QUIET,
): void {
  if (now - (state.told[kind] ?? 0) < quiet) return;
  const recent = Object.entries(state.told).filter(([, at]) => now - at < DAY);
  state.told = { ...Object.fromEntries(recent), [kind]: now };
  state.outbox.push({ key: `${kind}-${Math.floor(now / quiet)}`, ...mail });
}

export function note(state: State, text: string): void {
  state.notes = [...state.notes, text].slice(-30);
}
