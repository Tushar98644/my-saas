import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, jsonRequest, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { limitTool } from "@/lib/api/limits";
import { HUMAN_HEADER } from "@/lib/api/request-id";
import type { ApiErrorBody } from "@/lib/api/types";
import { resetEnvForTests } from "@/lib/env";
import { freezeClock } from "@/lib/timing-testing";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const trips = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/db/together", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/db/together")>();
  return {
    ...actual,
    together: (...args: Parameters<typeof actual.together>) => {
      trips.count += 1;
      return actual.together(...args);
    },
  };
});

const TOTAL = 2;
const SITE = "www.ottosensei.com";
const good = { success: true, hostname: SITE, action: "check" };
const verify = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const says = (answer: object) => verify.mockImplementation(async () => Response.json(answer));

function visit(ip: string, { token, cookie }: { token?: string; cookie?: string } = {}) {
  const req = jsonRequest("/api/check", {}, { ip });
  if (token) req.headers.set(HUMAN_HEADER, token);
  if (cookie) req.headers.set("cookie", cookie);
  const limits = { signedOut: 3, free: 4, pro: 6, together: TOTAL };
  return limitTool(req, "check", { limits });
}
const errorOf = async (res: Response | null) => ((await res!.json()) as ApiErrorBody).error;
const codeOf = async (res: Response | null) => (await errorOf(res)).code;

function setKeys(site = "site-key", secret = "secret-key") {
  vi.stubEnv("TURNSTILE_SITE_KEY", site);
  vi.stubEnv("TURNSTILE_SECRET_KEY", secret);
  resetEnvForTests();
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  freezeClock();
  vi.stubGlobal("fetch", verify);
  verify.mockClear();
  says(good);
  vi.stubEnv("NEXT_PUBLIC_APP_URL", `https://${SITE}`);
  setKeys();
  for (const level of ["error", "warn", "info"] as const)
    vi.spyOn(console, level).mockImplementation(() => {});
  for (let n = 0; n < TOTAL; n++) expect(await visit(`198.51.100.${n}`)).toBeNull();
  trips.count = 0;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetEnvForTests();
});

describe("a free tool past everybody's total", () => {
  it("costs a visit under the total nothing: one trip to the database, Cloudflare not asked", async () => {
    await resetDb();
    expect(await visit("203.0.113.1", { token: "any" })).toBeNull();
    expect(trips.count).toBe(1);
    expect(verify).not.toHaveBeenCalled();
  });

  it.each([
    ["", ""],
    ["site-key", ""],
    ["", "secret-key"],
  ])("refuses as it always did without both keys (%j, %j)", async (site, secret) => {
    setKeys(site, secret);
    expect(await errorOf(await visit("203.0.113.1", { token: "any" }))).toEqual({
      code: "rate_limited",
      message: "Otto is very busy right now. Sign in to keep going, or try again later.",
      reason: "busy",
    });
    expect(trips.count).toBe(1);
    expect(verify).not.toHaveBeenCalled();
  });

  it("asks for a check, with its words in the visitor's language", async () => {
    const res = await visit("203.0.113.1", { cookie: "otto_lang=de" });
    expect(res?.status).toBe(429);
    const { code, check } = await errorOf(res);
    expect(code).toBe("human_check");
    expect(check).toMatchObject({ siteKey: "site-key", action: "check" });
    expect(check?.words.cancel).toBe("Nicht jetzt");
    expect(verify).not.toHaveBeenCalled();
  });

  it("lets a person through who passed it, and tells Cloudflare nothing of them", async () => {
    expect(await visit("203.0.113.1", { token: "proof" })).toBeNull();
    const [url, init] = verify.mock.calls[0]!;
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(String(init.body)).toBe("secret=secret-key&response=proof");
  });

  it("counts asking and passing as one of the person's own uses", async () => {
    for (let i = 0; i < 3; i++) {
      expect(await codeOf(await visit("203.0.113.1"))).toBe("human_check");
      expect(await visit("203.0.113.1", { token: "proof" })).toBeNull();
    }
    const refused = await visit("203.0.113.1", { token: "proof" });
    expect((await errorOf(refused)).message).toContain("That's all for today without an account");
  });

  it("stops one address that only ever asks", async () => {
    const codes: string[] = [];
    for (let i = 0; i < 7; i++) codes.push(await codeOf(await visit("203.0.113.1")));
    expect(codes).toEqual([...Array(6).fill("human_check"), "rate_limited"]);
  });

  it.each([
    ["made up", { success: false, "error-codes": ["invalid-input-response"] }],
    ["used before", { success: false, "error-codes": ["timeout-or-duplicate"] }],
    ["for another tool", { ...good, action: "import" }],
    ["for no tool", { success: true, hostname: SITE }],
    ["from another site", { ...good, hostname: "evil.example" }],
    ["of Cloudflare's test keys, on the real site", { success: true, hostname: "example.com" }],
  ])("asks again for a proof %s", async (_case, answer) => {
    says(answer);
    expect(await codeOf(await visit("203.0.113.1", { token: "proof" }))).toBe("human_check");
  });

  it("doesn't send Cloudflare a proof longer than any of its own", async () => {
    const token = "x".repeat(2_049);
    expect(await codeOf(await visit("203.0.113.1", { token }))).toBe("human_check");
    expect(verify).not.toHaveBeenCalled();
  });

  it.each([
    ["can't be reached", async () => Promise.reject(new TypeError("fetch failed"))],
    ["answers with a page", async () => new Response("<html>", { status: 502 })],
    ["has a problem", async () => Response.json({ "error-codes": ["internal-error"] })],
    [
      "knows no such secret",
      async () => Response.json({ "error-codes": ["invalid-input-secret"] }),
    ],
  ])("stays shut when Cloudflare %s", async (_case, answer) => {
    verify.mockImplementation(answer);
    expect(await codeOf(await visit("203.0.113.1", { token: "proof" }))).toBe("rate_limited");
  });

  it("ends for everybody at twice the total again, and asks nobody after that", async () => {
    const pass = (n: number) => visit(`203.0.113.${n}`, { token: "proof" });
    for (let n = 1; n <= 2 * TOTAL; n++) expect(await pass(n)).toBeNull();
    expect(await codeOf(await pass(50))).toBe("rate_limited");
    verify.mockClear();
    expect(await codeOf(await pass(51))).toBe("rate_limited");
    expect(await codeOf(await visit("203.0.113.52"))).toBe("rate_limited");
    expect(verify).not.toHaveBeenCalled();
  });

  it("never asks somebody signed in", async () => {
    await signInAs();
    expect(await visit("203.0.113.1")).toBeNull();
  });

  it("can be tried on localhost with Cloudflare's test keys", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    resetEnvForTests();
    says({ success: true, hostname: "example.com" });
    expect(await visit("203.0.113.1", { token: "XXXX.DUMMY.TOKEN.XXXX" })).toBeNull();
  });
});
