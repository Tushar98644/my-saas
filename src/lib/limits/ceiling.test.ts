import { like } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { cookieJar, jsonRequest, resetDb } from "@/features/auth/lib/test-helpers";
import { withApiLocale } from "@/lib/api/localize";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "@/lib/time";
import { burstAllowed, forgetBurst } from "./burst-limit";
import {
  CEILING_BATCH,
  CEILINGS,
  pastShutDoor,
  reportHigh,
  pastCeiling,
  resetCeilingsForTests,
  type Door,
} from "./ceiling";
import { CALLS_PER_MINUTE, refusePageFlood, SIGNED_OUT } from "./flood";
import { rateLimitsAtOnce } from "./rate-limit";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const session = vi.hoisted(() => ({ id: null as string | null, unsure: false, checks: 0 }));
vi.mock("@/features/auth/lib/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  sessionHint: async () => {
    session.checks += 1;
    return { id: session.id, unsure: session.unsure };
  },
}));

const outage = vi.hoisted(() => ({ on: false }));
vi.mock("./rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./rate-limit")>();
  return {
    ...actual,
    rateLimitsAtOnce: (...args: Parameters<typeof actual.rateLimitsAtOnce>) =>
      outage.on ? Promise.reject(new Error("database down")) : actual.rateLimitsAtOnce(...args),
  };
});

const GOOGLE = "66.249.66.1";
const LIAR = "203.0.113.99";
vi.mock("node:dns/promises", () => {
  const host = "crawl-66-249-66-1.googlebot.com";
  class Resolver {
    async reverse(address: string) {
      if (address === GOOGLE || address === LIAR) return [host];
      throw new Error("ENOTFOUND");
    }
    resolve4 = async () => [GOOGLE];
  }
  return { Resolver, default: { Resolver } };
});

const NOW = Date.UTC(2026, 10, 7, 12, 30, 0);
const NETWORK = "203.0.113.7";

async function shut(door: Door, now = NOW): Promise<void> {
  const cost = CEILINGS[door].hour;
  await rateLimitsAtOnce([{ key: `ceiling:${door}:hour`, max: 1, windowMs: HOUR_MS, cost }], now);
  for (let i = 0; i < CEILING_BATCH; i++) await pastCeiling(door, NETWORK, { now });
}

const USER = "00000000-0000-4000-8000-000000000001";
function signIn(id: string | null): void {
  session.id = id;
  cookieJar.set("sb-test-auth-token", "made-up or real");
}

beforeEach(async () => {
  session.id = null;
  session.checks = 0;
  outage.on = false;
  cookieJar.clear();
  resetCeilingsForTests();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await resetDb();
});

describe("a door's ceiling", () => {
  it("shuts once everybody's calls pass it, tells the owner, and opens in the next hour", async () => {
    await shut("board");
    expect(await pastCeiling("board", NETWORK, { now: NOW })).toBe(HOUR_MS / 2);
    expect(vi.mocked(console.error).mock.calls.flat().join(" ")).toContain("ceiling.reached");
    expect(await pastCeiling("mcp", NETWORK, { now: NOW })).toBeNull();
    expect(await pastCeiling("board", NETWORK, { now: NOW + HOUR_MS })).toBeNull();
  });

  it("tells the owner once when a day's total passes a third, and shuts nothing", () => {
    for (let count = 1; count <= 90; count++) reportHigh("check", count, 90);
    for (let count = 25; count <= 90; count += 25) reportHigh("api", count, 90, 25);
    const told = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(told.match(/"ceiling.high"|ceiling\.high/g)).toHaveLength(2);
  });

  it("opens to an account, for one person's worth of calls however many addresses share it", async () => {
    await shut("board");
    signIn(USER);
    expect(await pastCeiling("board", NETWORK, { now: NOW })).toBeNull();
    await (
      await getDb()
    )
      .update(rateLimits)
      .set({ count: 498 })
      .where(like(rateLimits.key, "past-door:%"));
    let passed = 0;
    for (let n = 0; n < 20; n++) if (await pastShutDoor(`10.0.0.${n}`, { now: NOW })) passed++;
    expect(passed).toBe(2);
  });

  it("stops looking at a network's made-up sessions after a few", async () => {
    await shut("board");
    session.id = null;
    cookieJar.set("sb-test-auth-token", "an old one");
    for (let i = 0; i < 20; i++)
      expect(await pastCeiling("board", NETWORK, { now: NOW })).not.toBeNull();
    expect(session.checks).toBe(3);
    cookieJar.clear();
    await pastCeiling("board", "198.51.100.1", { now: NOW });
    expect(session.checks).toBe(3);
    signIn(USER);
    expect(await pastCeiling("board", NETWORK, { now: NOW })).toBeNull();
    session.id = null;
    for (let i = 0; i < 40; i++) {
      cookieJar.set("sb-test-auth-token", `made-up ${i}`);
      await pastCeiling("board", NETWORK, { now: NOW });
    }
    expect(session.checks).toBe(21);
    signIn(USER);
    expect(await pastCeiling("board", NETWORK, { now: NOW })).toBeNull();
  });

  it("holds no failure of Supabase's against a member", async () => {
    await shut("board");
    signIn(USER);
    Object.assign(session, { id: null, unsure: true });
    for (let i = 0; i < 6; i++) await pastCeiling("board", NETWORK, { now: NOW });
    Object.assign(session, { id: USER, unsure: false });
    expect(await pastCeiling("board", NETWORK, { now: NOW })).toBeNull();
  });

  it("holds one server to a tenth of an hour while the database can't count", async () => {
    outage.on = true;
    let passed = 0;
    for (let i = 0; i < CEILINGS.mcp.hour; i++)
      if ((await pastCeiling("mcp", NETWORK, { now: NOW })) === null) passed++;
    expect(passed).toBe(CEILINGS.mcp.hour / 10);
    expect(await pastCeiling("mcp", NETWORK, { now: NOW + MINUTE_MS })).toBeNull();
  });

  it("leaves room for the hour in the day", () => {
    for (const { hour, day } of Object.values(CEILINGS)) {
      expect(day).toBeGreaterThan(hour);
      expect(day).toBeLessThan((hour * DAY_MS) / HOUR_MS);
    }
  });
});

describe("a flood", () => {
  const call = (path: string, ip = NETWORK) =>
    withApiLocale<[Request]>(async () => Response.json({ ok: true }))(
      jsonRequest(path, {}, { ip }),
    );

  it("from one address is refused, and other addresses are not", async () => {
    for (let i = 0; i < SIGNED_OUT.minute; i++) expect((await call("/api/test")).status).toBe(200);
    expect((await call("/api/test")).status).toBe(429);
    expect((await call("/api/test", "198.51.100.1")).status).toBe(200);
  });

  it("from one address never uses up what everybody has together, and an account gets past it", async () => {
    const aMinuteLater = () =>
      ["flood", "flood:own"].forEach((key) => forgetBurst(`${key}:${NETWORK}`));
    let passed = 0;
    for (let i = 0; i < SIGNED_OUT.hour * 2; i++) {
      if (i % SIGNED_OUT.minute === 0) aMinuteLater();
      if ((await call("/api/test")).status === 200) passed++;
    }
    expect(passed).toBe(SIGNED_OUT.hour);
    expect(CEILINGS.api.hour).toBeGreaterThanOrEqual(SIGNED_OUT.hour * 15);
    expect((await call("/api/test", "198.51.100.1")).status).toBe(200);
    aMinuteLater();
    signIn(null);
    expect((await call("/api/test")).status).toBe(429);
    signIn(USER);
    expect((await call("/api/test")).status).toBe(200);
  });

  it("of sign-ins or email links from one address stops for the hour, and never shuts the door to others", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < SIGNED_OUT.hour + 1; i++) {
      if (i % SIGNED_OUT.minute === 0)
        ["flood", "flood:open"].forEach((key) => forgetBurst(`${key}:${NETWORK}`));
      statuses.push((await call("/api/auth/expired")).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(SIGNED_OUT.hour);
    await shut("open", Date.now());
    expect((await call("/api/auth/expired", "198.51.100.1")).status).toBe(200);
  });

  it("of page views' notes shuts nothing else", async () => {
    for (let i = 0; i < CALLS_PER_MINUTE; i++) await call("/api/activity");
    const [counted] = await rateLimitsAtOnce([
      { key: "ceiling:api:hour", max: 1, windowMs: HOUR_MS },
    ]);
    expect(counted?.allowed).toBe(true);
  });

  it("on the pages made on request answers with a page, and never refuses a real search engine", async () => {
    await shut("pages", Date.now());
    await shut("crawlers", Date.now());
    const visit = (agent: string, ip = "198.51.100.3") =>
      refusePageFlood(
        new Request("https://otto.test/company/acme", {
          headers: { "user-agent": agent, "x-forwarded-for": ip },
        }),
      );
    const refused = await visit("Mozilla/5.0 Chrome/143.0");
    expect(refused?.status).toBe(429);
    expect(refused?.headers.get("content-type")).toContain("text/html");
    expect(refused?.headers.get("cache-control")).toBe("no-store");
    const googlebot = "Mozilla/5.0 (compatible; Googlebot/2.1)";
    expect(await visit(googlebot, GOOGLE)).toBeNull();
    expect((await visit(googlebot))?.status).toBe(429);
    expect((await visit(googlebot, LIAR))?.status).toBe(429);
  });

  it("lets a real search engine read more pages in a minute than a person may", async () => {
    const visit = (ip: string) =>
      refusePageFlood(
        new Request("https://otto.test/company/acme", {
          headers: {
            "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)",
            "x-forwarded-for": ip,
          },
        }),
      );
    for (let i = 0; i < 31; i++) expect(await visit(GOOGLE), `visit ${i + 1}`).toBeNull();
    const liar: (number | undefined)[] = [];
    for (let i = 0; i < 31; i++) liar.push((await visit(LIAR))?.status);
    expect(liar.at(-1)).toBe(429);
  });

  it("never shuts sign-in, the extension, a health check or a link in our emails", async () => {
    await shut("api", Date.now());
    expect((await call("/api/test", "198.51.100.2")).status).toBe(429);
    for (const path of [
      "/api/auth/request-code",
      "/auth/callback",
      "/api/extension/profile",
      "/api/health",
      "/api/notifications/unsubscribe",
      "/api/company-alerts/unsubscribe",
      "/api/company-alerts/confirm",
    ])
      expect((await call(path, "198.51.100.2")).status, path).toBe(200);
    expect((await call("/api/authors", "198.51.100.2")).status).toBe(429);
  });

  it("of new addresses doesn't hand a refused one a fresh allowance", () => {
    for (let i = 0; i < 48_000; i++) burstAllowed(`old:${i}`, 1, HOUR_MS, NOW);
    expect(burstAllowed("bot", 1, HOUR_MS, NOW)).toBe(true);
    for (let i = 0; i < 4_500; i++) burstAllowed(`new:${i}`, 1, HOUR_MS, NOW);
    expect(burstAllowed("bot", 1, HOUR_MS, NOW)).toBe(false);
  });
});
