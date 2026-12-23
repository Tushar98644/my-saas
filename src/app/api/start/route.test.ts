import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as readMe } from "@/app/api/me/route";
import { getDb } from "@/db/client";
import { userSettings } from "@/db/schema";
import { countStatements, execSql } from "@/db/testing";
import { clearSession } from "@/features/auth/lib/session";
import { AUTH_COOKIE, cookieJar, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { calendarDay } from "@/lib/analytics/activity";
import { captureServerEvent, captureBatch } from "@/lib/analytics/server";
import { POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/lib/analytics/config", () => ({ posthogKey: () => process.env.TEST_POSTHOG_KEY }));
vi.mock("@/lib/analytics/server", () => ({
  captureServerEvent: vi.fn(),
  captureBatch: vi.fn(),
}));

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

const PERSON =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
// Without what signing up itself sends.
async function signIn() {
  const user = await signInAs("ada@example.com");
  vi.clearAllMocks();
  return user;
}
const ask = (body: object = {}, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/start", {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": PERSON, ...headers },
      body: JSON.stringify(body),
    }),
  );
const events = () =>
  vi.mocked(captureServerEvent).mock.calls.map(([, name, props]) => [name, props]);
const day = calendarDay(Date.now(), "Asia/Tokyo");

describe("POST /api/start", () => {
  it("carries nothing but the signed-out answer without a session", async () => {
    const res = await ask();
    expect(await res.json()).toMatchObject({ ok: true, me: { user: null }, seeds: {} });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("answers what GET /api/me does, with the lists, from one statement, and is never kept", async () => {
    const user = await signIn();
    const [res, statements] = await countStatements(() => ask());
    expect(statements).toBe(1);
    const { me, seeds } = await res.json();
    expect({ ok: true, ...me }).toEqual(await (await readMe()).json());
    expect(seeds.applications).toMatchObject({ ok: true, applications: [] });
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("set-cookie")).toContain(`otto_si=${user.id.slice(0, 8)}`);
    expect(events()).toEqual([]);
  });

  it("counts the visit with the answer: the day once, the email, the visitor and how the last page was left", async () => {
    vi.stubEnv("TEST_POSTHOG_KEY", "phc_test");
    const user = await signIn();
    const visitor = { id: "019b0000-0000-7000-8000-000000000001", linked: false };
    const session = "019b0000-0000-7000-8000-000000000002";
    const now = Date.now();
    const said = {
      at: now,
      path: "/dashboard/jobs",
      search: "?utm_source=otto&utm_medium=email&utm_campaign=weekly_jobs",
      timeZone: "Asia/Tokyo",
      visitor,
      notes: {
        at: now - 60_000,
        session,
        items: [{ type: "leave", route: "/dashboard", seconds: 9, age: 5 }],
      },
    };
    const [res, statements] = await countStatements(() => ask(said));
    expect(statements).toBe(1);
    const { visit } = await res.json();
    expect(visit).toEqual({ day, identified: true });
    expect(events()).toEqual([
      ["dashboard_viewed", { section: "jobs" }],
      ["email_clicked", { campaign: "weekly_jobs" }],
      ["returned", { section: "jobs" }],
    ]);
    expect(vi.mocked(captureBatch).mock.calls[0]![0]).toMatchObject([
      { event: "$identify", distinctId: user.id, properties: { $anon_distinct_id: visitor.id } },
      { event: "signed_in", distinctId: user.id },
      { event: "$pageleave", age: 60_005, properties: { $session_id: session } },
    ]);

    // Another browser on the same day, then this one again.
    vi.clearAllMocks();
    await ask({ ...said, search: "" });
    await ask({ ...said, search: "", day, visitor: { ...visitor, linked: true } });
    expect(events().map(([name]) => name)).toEqual(["dashboard_viewed", "dashboard_viewed"]);

    // Looked at again, not opened: no visit, and no day either.
    vi.clearAllMocks();
    const back = await ask({ ...said, search: "", back: true, notes: undefined });
    expect((await back.json()).visit).toEqual({ day: null, identified: true });
    expect(events()).toEqual([]);

    vi.clearAllMocks();
    await execSql("update user_settings set active_on = active_on - 3");
    await ask({ ...said, search: "" });
    expect(events()[1]).toEqual(["returned", { section: "jobs", days_away: 3 }]);
  });

  it("marks no day for a session that ended, though its cookie still names the account", async () => {
    vi.stubEnv("TEST_POSTHOG_KEY", "phc_test");
    await signIn();
    const token = cookieJar.get(AUTH_COOKIE)!.value;
    await clearSession();
    cookieJar.set(AUTH_COOKIE, token);
    const res = await ask({ path: "/dashboard", timeZone: "Asia/Tokyo" });
    expect(await res.json()).toMatchObject({ me: { user: null }, seeds: {} });
    const settings = await (await getDb()).select().from(userSettings);
    expect(settings.filter(({ activeOn }) => activeOn)).toEqual([]);
  });

  it("counts nobody who refuses it, and no crawler", async () => {
    vi.stubEnv("TEST_POSTHOG_KEY", "phc_test");
    await signIn();
    const refusing: Record<string, string>[] = [{ dnt: "1" }, { "user-agent": "Googlebot/2.1" }];
    for (const headers of refusing) {
      const { visit } = await (await ask({ path: "/dashboard" }, headers)).json();
      expect(visit).toEqual({ day: null, identified: false });
    }
    expect(events()).toEqual([]);
    expect(captureBatch).not.toHaveBeenCalled();
  });
});
