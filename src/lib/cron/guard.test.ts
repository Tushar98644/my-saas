import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/guard/route";
import { getDb } from "@/db/client";
import { jobFilesState, rateLimits, users } from "@/db/schema";
import { createUser, resetDb } from "@/features/auth/lib/test-helpers";
import { JOB_TABLES } from "@/features/jobs/lib/db/bootstrap";
import { resetEnvForTests } from "@/lib/env";
import { numbers } from "../../../workers/guard/src/config";
import { DOORS, siteNumbers } from "../../../workers/guard/src/services";
import { loadState } from "../../../workers/guard/src/state";
import { readGuardNumbers, SHARED } from "./guard";

const DAY = 24 * 60 * 60 * 1_000;
const TODAY = Date.UTC(2026, 11, 24);
const NOW = TODAY + 2.55 * 60 * 60 * 1_000;
const YESTERDAY = TODAY - DAY;

beforeEach(resetDb);

describe("readGuardNumbers", () => {
  it("reads yesterday's shared totals, each beside its limit", async () => {
    await (await getDb()).insert(rateLimits).values([
      { key: "ceiling:board:day", windowStart: YESTERDAY, count: 9_100 },
      { key: "ceiling:board:hour", windowStart: YESTERDAY, count: 3_000 },
      { key: "ceiling:pages:day", windowStart: TODAY, count: 7 },
      { key: "free:new:pages", windowStart: YESTERDAY, count: 10_000 },
      { key: "check:everyone", windowStart: YESTERDAY, count: 12 },
      { key: "code:everyone", windowStart: YESTERDAY, count: 60 },
      { key: "code:ip:day:203.0.113.9", windowStart: YESTERDAY, count: 9 },
    ]);
    const { doors, databaseBytes, connections, maxConnections } = await readGuardNumbers(NOW);
    const used = Object.fromEntries(doors.filter((door) => door.used > 0).map((d) => [d.key, d]));
    expect(used).toEqual({
      "ceiling:board:day": { key: "ceiling:board:day", used: 9_100, limit: 12_000 },
      "free:new:pages": { key: "free:new:pages", used: 10_000, limit: 10_000 },
      "check:everyone": { key: "check:everyone", used: 12, limit: 4_500 },
      "code:everyone": { key: "code:everyone", used: 60, limit: 60 },
    });
    expect(doors.map(({ key }) => key)).toEqual(
      expect.arrayContaining([
        "ceiling:claude:day",
        "free:ai",
        "free:new:posts",
        "import:everyone",
      ]),
    );
    expect(databaseBytes).toBeGreaterThan(1e6);
    expect(connections).toBeGreaterThanOrEqual(0);
    expect(maxConnections).toBeGreaterThan(0);
  });

  it("names accounts at their page limit by id and plan only, and changes nothing", async () => {
    const db = await getDb();
    const [free, busy, pro, calm] = await Promise.all(
      ["free", "busy", "pro", "calm"].map((name) => createUser(`${name}@example.com`)),
    );
    if (!free || !busy || !pro || !calm) throw new Error("no users");
    await db.update(users).set({ plan: "pro" }).where(eq(users.id, pro.id));
    await db.update(users).set({ plan: "pro" }).where(eq(users.id, calm.id));
    const row = (id: string, count: number, windowStart = YESTERDAY) => ({
      key: `daily-pages:user:${id}`,
      windowStart,
      count,
    });
    const rows = [row(free.id, 121), row(busy.id, 119), row(pro.id, 501), row(calm.id, 499)];
    await db.insert(rateLimits).values([...rows, row(busy.id, 400, TODAY - 2 * DAY)]);
    const before = await db.select().from(rateLimits);

    const answer = await readGuardNumbers(NOW);
    expect(answer.stopped).toEqual([
      { id: pro.id, plan: "pro", pages: 501 },
      { id: free.id, plan: "free", pages: 121 },
    ]);
    expect(JSON.stringify(answer)).not.toContain("example.com");
    expect(await db.select().from(rateLimits)).toEqual(before);
  });

  it("counts yesterday's new accounts beside the seven days before, and the age of the job list", async () => {
    const db = await getDb();
    expect((await readGuardNumbers(NOW)).jobsHours).toBeNull();
    const joined = [1, 2, 25, 30, 200].map((hours) => TODAY - hours * 60 * 60 * 1_000);
    for (const [i, createdAt] of joined.entries()) {
      const { id } = await createUser(`person${i}@example.com`);
      await db.update(users).set({ createdAt }).where(eq(users.id, id));
    }
    await db
      .insert(jobFilesState)
      .values({ version: "v1", exportedAt: NOW - 21 * 60 * 60 * 1_000 });
    const answer = await readGuardNumbers(NOW);
    expect(answer.newAccounts).toBe(2);
    expect(answer.newAccountsNormally).toBeCloseTo(2 / 7);
    expect(answer.jobsHours).toBeCloseTo(21);
  });
});

it("has a name in easy words for every shared limit", () => {
  expect([...SHARED.keys()].filter((key) => !DOORS[key])).toEqual([]);
});

describe("/api/cron/guard", () => {
  const SECRET = "guard-secret-for-tests-0123456789";
  const openRouter = vi.fn<(url: string) => Promise<Response>>();
  beforeEach(() => {
    vi.stubEnv("GUARD_SECRET", SECRET);
    vi.stubEnv("CRON_SECRET", "cron-secret-for-tests-0123456789");
    vi.stubEnv("OPENROUTER_API_KEY", "or_test");
    vi.stubGlobal("fetch", openRouter);
    openRouter.mockImplementation(async () =>
      Response.json({ data: { usage: 12.5, limit: 2, limit_reset: "daily", label: "sk-or" } }),
    );
    resetEnvForTests();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetEnvForTests();
  });
  const call = (authorization = `Bearer ${SECRET}`) =>
    GET(new Request("http://localhost/api/cron/guard", { headers: { authorization } }));

  it("answers nobody without its own secret, not even the one of the daily jobs", async () => {
    for (const wrong of ["", "Bearer nope", SECRET, "Bearer cron-secret-for-tests-0123456789"])
      expect((await call(wrong)).status).toBe(401);
    vi.stubEnv("GUARD_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect(openRouter).not.toHaveBeenCalled();
  });

  it("answers what the guard's own reader understands", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const state = await loadState({ GUARD: { get: async () => null, put: async () => undefined } });
    const { rows } = siteNumbers(await res.json(), numbers({} as never), state);
    expect(rows.map(({ name }) => name)).toContain("Our own daily limits, yesterday");
    expect(rows.at(-1)).toMatchObject({ limit: "$2", level: "later" });
    expect(state.aiSpent).toBe(12.5);
  });

  it("still answers when OpenRouter doesn't, and gives nothing else of its answer away", async () => {
    expect(((await (await call()).json()) as { ai: unknown }).ai).toEqual({
      usage: 12.5,
      limit: 2,
      reset: "daily",
    });
    openRouter.mockImplementation(async () => new Response("", { status: 500 }));
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ai: null });
  });

  // As in production, where 20261222044026_drop_job_tables.sql has taken them away.
  it("needs none of the job tables", async () => {
    const db = await getDb();
    const rename = async (from: string, to: string) => {
      for (const table of JOB_TABLES)
        await db.execute(sql.raw(`alter table public.${from}${table} rename to ${to}${table}`));
    };
    await rename("", "gone_");
    try {
      expect((await call()).status).toBe(200);
    } finally {
      await rename("gone_", "");
    }
  });
});
