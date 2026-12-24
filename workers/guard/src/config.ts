import { Unread } from "./http";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// The two parts of Cloudflare's runtime the guard uses, written out so that it needs no package.
type Store = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
};
export type Scheduled = { scheduledTime: number };

// Presets, public like all of this: a variable of the same name set in Cloudflare's dashboard wins (docs/guard.md).
const NUMBERS = {
  FLOOR_15MIN: 2_000,
  TIMES_NORMAL: 5,
  PROGRAM_SHARE: 0.6,
  PROGRAM_DAY: 20_000,
  PROGRAM_MINUTE: 25,
  ALL_MINUTE: 100,
  SLOW_DAY: 6_000,
  ALL_DAY: 25_000,
  UPLOADS_DAY: 300,
  OLD_BROWSER_MINUTE: 10,
  OLD_BROWSER_DAY: 3_000,
  ADDRESS_DAY: 10_000,
  PANIC_HOUR: 20_000,
  STILL_BUSY_HOUR: 500,
  VERCEL_REQUESTS_MONTH: 1_000_000,
  VERCEL_CPU_HOURS: 4,
  SUPABASE_EGRESS_GB: 5,
  SUPABASE_DB_MB: 500,
  SUPABASE_USERS: 50_000,
  R2_WRITES_DAY: 5_000,
  R2_WRITES_MONTH: 1_000_000,
  R2_READS_MONTH: 10_000_000,
  R2_GB: 10,
  EMAILS_MONTH: 3_000,
  EMAILS_DAY: 100,
} as const;
export type Numbers = Record<keyof typeof NUMBERS, number>;

type Name =
  | "VERCEL_TOKEN"
  | "VERCEL_TEAM_ID"
  | "VERCEL_PROJECT_ID"
  | "SUPABASE_TOKEN"
  | "SUPABASE_ORG"
  | "CLOUDFLARE_TOKEN"
  | "CLOUDFLARE_ACCOUNT_ID"
  | "GUARD_SECRET"
  | "RESEND_API_KEY"
  | "EMAIL_FROM"
  | "ALERT_TO"
  | "HEARTBEAT_URL";
export type Env = { GUARD: Store; GUARD_MODE?: string; SITE_URL?: string } & {
  [name in Name | keyof Numbers]?: string;
};

const NAMES = Object.keys(NUMBERS) as (keyof Numbers)[];

// "5,000" and "5 000" are 5000, as people write it.
const typed = (env: Env, name: keyof Numbers) => Number(env[name]?.replace(/[,_\s]/g, ""));

export const numbers = (env: Env): Numbers =>
  Object.fromEntries(
    NAMES.map((name) => [name, typed(env, name) > 0 ? typed(env, name) : NUMBERS[name]]),
  ) as Numbers;

// Variables that are set, but to something that is no number: the preset holds instead.
export const notNumbers = (env: Env) =>
  NAMES.filter((name) => env[name] !== undefined && !(typed(env, name) > 0));

export function setting(env: Env, name: Name): string {
  const value = env[name]?.trim();
  if (!value) throw new Unread(`${name} is not set`);
  return value;
}
