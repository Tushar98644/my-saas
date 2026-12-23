import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { cookieJar, jsonRequest, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { SEARCHES_PER_DAY, WORKED_OUT } from "@/features/board/lib/http";
import { burstAllowed, forgetBurst } from "@/lib/limits/burst-limit";
import { CEILINGS } from "@/lib/limits/ceiling";
import { SIGNED_OUT } from "@/lib/limits/flood";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { POST as note } from "./activity/route";
import { GET as board } from "./board/route";
import { GET as company } from "./board/companies/[slug]/route";
import { GET as founders } from "./board/companies/[slug]/founders/route";
import { POST as feedback } from "./feedback/route";

// What everybody shares is never one network's to use up, nor one that refuses a member.

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

vi.mock("@/lib/analytics/config", () => ({ posthogKey: () => "phc_test" }));

const IP = "203.0.113.60";

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  vi.stubGlobal("fetch", async () => new Response("{}"));
  for (const level of ["error", "warn", "info"] as const)
    vi.spyOn(console, level).mockImplementation(() => {});
});

afterEach(() => vi.unstubAllGlobals());

describe("a door everybody shares", () => {
  it("takes no more visit notes from one network than its part", async () => {
    const items = Array.from({ length: 20 }, () => ({
      type: "leave",
      route: "/pricing",
      age: 0,
      seconds: 5,
    }));
    const send = async (ip: string) => {
      const req = jsonRequest("/api/activity", { items }, { ip });
      req.headers.set("user-agent", "Mozilla/5.0 (Macintosh) Safari/605.1.15");
      return (await note(req)).json();
    };
    for (let i = 0; i < 30; i++) expect(await send(IP)).toMatchObject({ ok: true, noted: true });
    ["flood", "activity"].forEach((key) => forgetBurst(`${key}:${IP}`));
    expect(await send(IP)).toMatchObject({ ok: true, noted: false });
    expect(CEILINGS.activity.hour).toBeGreaterThan(30 * 20 * 3);
    expect(await send("198.51.100.60")).toMatchObject({ noted: true });
  });

  it("counts a company's answers with the board's", async () => {
    burstAllowed(`board:worked-out:${IP}`, 1, HOUR_MS, Date.now(), WORKED_OUT.hour);
    const context = { params: Promise.resolve({ slug: "acme" }) };
    for (const read of [company, founders]) {
      const req = new Request("http://localhost/api/board/companies/acme", {
        headers: { "x-forwarded-for": IP },
      });
      expect((await read(req, context)).status).toBe(429);
    }
    const moved = await company(
      new Request("http://localhost/api/board/companies/acme?x=1"),
      context,
    );
    expect(moved.status).toBe(308);
  });

  it("takes a day's job searches from one network, and more from an account", async () => {
    const search = () =>
      board(
        new Request("http://localhost/api/board?q=welder", { headers: { "x-forwarded-for": IP } }),
      );
    expect((await search()).status).toBe(200);
    burstAllowed(`board:searches:${IP}`, 1, DAY_MS, Date.now(), SEARCHES_PER_DAY);
    const refused = await search();
    expect(refused.status).toBe(429);
    expect(await refused.text()).toContain("Sign in for free to go on, or try again in");
    await signInAs();
    expect((await search()).status).toBe(200);
  });

  it("counts a member's search once, however many of its network's limits are used up", async () => {
    await signInAs();
    const spent = [
      ["flood:own:hour", HOUR_MS, SIGNED_OUT.hour],
      ["board:searches", DAY_MS, SEARCHES_PER_DAY],
      ["board:worked-out", HOUR_MS, WORKED_OUT.hour],
    ] as const;
    for (const [key, windowMs, most] of spent)
      burstAllowed(`${key}:${IP}`, 1, windowMs, Date.now(), most);
    const headers = { "x-forwarded-for": IP };
    for (const times of [1, 2]) {
      const res = await board(new Request("http://localhost/api/board?q=welder", { headers }));
      expect(res.status).toBe(200);
      const rows = await (await getDb()).select().from(rateLimits);
      expect(rows.find(({ key }) => key.startsWith("past-door:any:"))?.count).toBe(times);
    }
  });

  it("full of strangers' feedback still takes a member's", async () => {
    const send = (ip: string) =>
      feedback(jsonRequest("/api/feedback", { kind: "idea", message: "A dark theme" }, { ip }));
    expect((await send(IP)).status).toBe(200);
    await (await getDb()).update(rateLimits).set({ count: 100 });
    const refused = await send("198.51.100.61");
    expect(refused.status).toBe(429);
    expect(await refused.text()).toMatch(/Try again in \d+ (hours?|minutes?)\./);
    await signInAs();
    expect((await send("198.51.100.62")).status).toBe(200);
  });
});
