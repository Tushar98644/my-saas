import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { EMAIL_LIMITS, FREE_TOOLS } from "@/config/plans";
import { getDb } from "@/db/client";
import { jobFilesState, rateLimits, users } from "@/db/schema";
import { part, selecting, together } from "@/db/together";
import { freeAiLimits } from "@/features/auth/lib/free-totals";
import { DAILY_JOBS, dailyJobs, FREE_DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { env } from "@/lib/env";
import { CEILINGS } from "@/lib/limits/ceiling";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS } from "@/lib/time";

// What the guard outside the site (workers/guard, docs/guard.md) reads every morning: numbers and account ids, never an
// email, a name or an address. It only reads.
export type GuardNumbers = {
  databaseBytes: number;
  connections: number;
  maxConnections: number;
  // Yesterday's use of everything that everybody shares. A shut door stops counting, so one at its limit was shut.
  doors: { key: string; used: number; limit: number }[];
  newAccounts: number;
  newAccountsNormally: number;
  // Accounts that used up their result pages of yesterday: the limit has stopped them already.
  stopped: { id: string; plan: string; pages: number }[];
  jobsHours: number | null;
  // What OpenRouter says of our key, so that the guard needs no key that can spend money.
  ai: { usage?: unknown; limit?: unknown; reset?: unknown } | null;
};

export const SHARED = new Map<string, number>([
  ...Object.entries(CEILINGS).map(([door, { day }]) => [`ceiling:${door}:day`, day] as const),
  ...Object.entries(FREE_TOOLS).map(
    ([tool, limit]) => [`${tool}:everyone`, limit.together] as const,
  ),
  ["code:everyone", EMAIL_LIMITS.loginCodesPerDayTogether],
  ...[...dailyJobs("pages"), ...dailyJobs("posts"), ...freeAiLimits()].flatMap(
    ({ key, max, whole }) => (whole ? [[key, max] as const] : []),
  ),
]);

const PAGES = "daily-pages:user:";
const count = sql<number>`count(*)::int`;

async function readAiKey(): Promise<GuardNumbers["ai"]> {
  const key = env().OPENROUTER_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://openrouter.ai/api/v1/key", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`OpenRouter answered ${res.status}`);
    const { data } = (await res.json()) as { data: Record<string, unknown> };
    return { usage: data.usage, limit: data.limit, reset: data.limit_reset };
  } catch (error) {
    log.warn("cron.guard.ai_unread", { reason: String(error) });
    return null;
  }
}

export async function readGuardNumbers(now: number): Promise<GuardNumbers> {
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  const yesterday = today - DAY_MS;
  const most = sql`case when ${users.plan} = 'free' then ${FREE_DAILY_JOBS.pages}::int else ${DAILY_JOBS.pages}::int end`;
  const reading = readAiKey();
  const { server, doors, stopped, accounts, jobs } = await together(await getDb(), {
    server: part(
      {
        bytes: sql<number>`pg_database_size(current_database())`,
        connections: sql<number>`(select count(*)::int from pg_stat_activity)`,
        most: sql<number>`current_setting('max_connections')::int`,
      },
      (row) => sql`select ${row.bytes}, ${row.connections}, ${row.most}`,
    ),
    doors: part({ key: rateLimits.key, used: rateLimits.count }, (row) =>
      selecting
        .select(row)
        .from(rateLimits)
        .where(
          and(eq(rateLimits.windowStart, yesterday), inArray(rateLimits.key, [...SHARED.keys()])),
        ),
    ),
    stopped: part({ id: users.id, plan: users.plan, pages: rateLimits.count }, (row) =>
      selecting
        .select(row)
        .from(rateLimits)
        .innerJoin(users, eq(rateLimits.key, sql`${PAGES}::text || ${users.id}::text`))
        .where(and(eq(rateLimits.windowStart, yesterday), gte(rateLimits.count, most)))
        .orderBy(desc(rateLimits.count))
        .limit(20),
    ),
    accounts: part(
      {
        yesterday: sql<number>`count(*) filter (where ${users.createdAt} >= ${yesterday})::int`,
        week: count,
      },
      (row) =>
        selecting
          .select(row)
          .from(users)
          .where(and(gte(users.createdAt, today - 8 * DAY_MS), lt(users.createdAt, today))),
    ),
    jobs: part({ renewed: sql<number | null>`max(${jobFilesState.exportedAt})` }, (row) =>
      selecting.select(row).from(jobFilesState),
    ),
  });
  const used = new Map(doors.map((door) => [door.key, door.used]));
  const fresh = accounts[0]?.yesterday ?? 0;
  const renewed = jobs[0]?.renewed ?? null;
  return {
    databaseBytes: Number(server[0]?.bytes),
    connections: Number(server[0]?.connections),
    maxConnections: Number(server[0]?.most),
    doors: [...SHARED].map(([key, limit]) => ({ key, used: used.get(key) ?? 0, limit })),
    newAccounts: fresh,
    // The seven days before yesterday.
    newAccountsNormally: ((accounts[0]?.week ?? 0) - fresh) / 7,
    stopped,
    jobsHours: renewed === null ? null : (now - renewed) / HOUR_MS,
    ai: await reading,
  };
}
