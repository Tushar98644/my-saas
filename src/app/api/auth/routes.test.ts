import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mePayload } from "@/app/api/me/payload";
import { execSql } from "@/db/testing";
import { getCurrentUser } from "@/features/auth/lib/session";
import {
  AUTH_COOKIE,
  cookieJar,
  createUser,
  fakeAuth,
  jsonRequest,
  resetDb,
} from "@/features/auth/lib/test-helpers";
import { EMAIL_LIMITS } from "@/config/plans";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { HUMAN_HEADER } from "@/lib/api/request-id";
import { resetEnvForTests } from "@/lib/env";
import { resetBurstLimitsForTests } from "@/lib/limits/burst-limit";
import { freezeClock } from "@/lib/timing-testing";
import { GET as whoAmI } from "../me/route";
import { POST as logout } from "./logout/route";
import { POST as requestCode } from "./request-code/route";
import { POST as verify } from "./verify/route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

vi.mock("@/app/api/me/payload", async (original) => {
  const payload = await original<typeof import("@/app/api/me/payload")>();
  return { mePayload: vi.fn(payload.mePayload) };
});

const ask = (email: string, ip?: string) =>
  requestCode(jsonRequest("/api/auth/request-code", { email }, ip ? { ip } : undefined));
const check = (email: string, code: string, ip?: string) =>
  verify(jsonRequest("/api/auth/verify", { email, code }, ip ? { ip } : undefined));

function wrong(code: string): string {
  return String((Number(code) + 1) % 1_000_000).padStart(6, "0");
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetEnvForTests();
});

describe("POST /api/auth/request-code", () => {
  it("has Supabase email a code and answers the same for known and new addresses", async () => {
    await createUser("known@example.com");
    const known = await ask("known@example.com");
    const fresh = await ask("New@Example.com");

    expect(known.status).toBe(200);
    expect(fresh.status).toBe(200);
    expect(await known.json()).toEqual({ ok: true });
    expect(await fresh.json()).toEqual({ ok: true });
    expect(fakeAuth.sent).toEqual([
      {
        email: "known@example.com",
        code: expect.stringMatching(/^\d{6}$/),
        shouldCreateUser: true,
      },
      { email: "new@example.com", code: expect.stringMatching(/^\d{6}$/), shouldCreateUser: true },
    ]);
  });

  it("rejects a bad address with a plain message", async () => {
    const res = await ask("not-an-email");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "bad_request", message: "Enter a valid email address." },
    });
  });

  it("says sign-in isn't set up when Supabase isn't configured", async () => {
    fakeAuth.setConfigured(false);
    const res = await ask("ada@example.com");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      ok: false,
      error: {
        code: "auth_unavailable",
        message: "Sign-in isn't set up yet. Please try again later.",
      },
    });
  });

  it.each([
    [
      "Supabase's own per-address limit",
      new AuthApiError("wait", 429, "over_email_send_rate_limit"),
      429,
      "rate_limited",
    ],
    [
      "an SMTP failure",
      new AuthApiError("Error sending magic link email", 500, "unexpected_failure"),
      502,
      "email_unavailable",
    ],
    [
      "the built-in mailer refusing outside addresses",
      new AuthApiError("not authorized", 400, "email_address_not_authorized"),
      502,
      "email_unavailable",
    ],
    [
      "Supabase being unreachable",
      new AuthRetryableFetchError("fetch failed", 0),
      502,
      "email_unavailable",
    ],
    [
      "email sign-in switched off",
      new AuthApiError("disabled", 422, "otp_disabled"),
      503,
      "auth_unavailable",
    ],
  ] as const)("answers %s with %i %s", async (_case, error, status, code) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fakeAuth.failNext("signInWithOtp", error);
    const res = await ask("ada@example.com");
    expect(res.status).toBe(status);
    expect(await res.json()).toMatchObject({ ok: false, error: { code } });
    const counts = await (await getDb()).select().from(rateLimits);
    expect(counts.find(({ key }) => key === "code:everyone")?.count).toBe(0);
    const own = counts.filter(({ key }) => /^code:(ip|email):.*(?<!:failed)$/.test(key));
    expect(own.map(({ count }) => count)).toEqual(status > 500 ? [0, 0] : [1, 1]);
  });

  it("gives a visitor back the emails that failed, but not without end", async () => {
    freezeClock();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { loginCodesPerNetworkPerDay: most } = EMAIL_LIMITS;
    const failing = async (n: number) => {
      fakeAuth.failNext("signInWithOtp", new AuthRetryableFetchError("fetch failed", 0));
      return (await ask(`user${n}@example.com`)).status;
    };
    for (let n = 0; n < most; n++) expect(await failing(n % 2)).toBe(502);
    expect((await ask("user0@example.com")).status).toBe(200);
    for (let n = 1; n < most; n++) expect(await failing(n + 10)).toBe(502);
    expect((await ask("ada@example.com")).status).toBe(429);
    expect(fakeAuth.sent).toHaveLength(1);
  });

  it("keeps the address and IP out of the log when the database fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await execSql("alter table public.rate_limits rename to rate_limits_away");
    try {
      const sent = await ask("ada@example.com");
      const checked = await check("ada@example.com", "123456");
      expect(sent.status).toBe(500);
      expect(checked.status).toBe(500);
    } finally {
      await execSql("alter table public.rate_limits_away rename to rate_limits");
    }
    const output = JSON.stringify(error.mock.calls);
    expect(output).toContain("auth.request_code_failed");
    expect(output).toContain("auth.verify_failed");
    expect(output).toContain("does not exist");
    expect(output).not.toContain("ada@example.com");
    expect(output).not.toContain("203.0.113.7");
  });

  it("stops for everybody once the day's emails are used, and sends no more", async () => {
    freezeClock();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { loginCodesPerDayTogether: most } = EMAIL_LIMITS;
    for (let i = 0; i < most; i++)
      expect((await ask(`user${i}@example.com`, `10.0.${i}.1`)).status).toBe(200);
    const res = await ask("ada@example.com", "10.9.9.9");
    expect(res.status).toBe(429);
    expect((await res.json()).error.message).toContain("continue with Google");
    expect(fakeAuth.sent).toHaveLength(most);
  });

  describe("with the human check on", () => {
    const { loginCodesPerDayTogether: most, loginCodesUnchecked: unchecked } = EMAIL_LIMITS;
    const askWith = (proof: string, n: number) => {
      const req = jsonRequest(
        "/api/auth/request-code",
        { email: `person${n}@example.com` },
        { ip: `10.1.${n}.1` },
      );
      req.headers.set(HUMAN_HEADER, proof);
      return requestCode(req);
    };

    beforeEach(async () => {
      freezeClock();
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubEnv("TURNSTILE_SITE_KEY", "site-key");
      vi.stubEnv("TURNSTILE_SECRET_KEY", "secret-key");
      resetEnvForTests();
      vi.stubGlobal("fetch", async (_url: string, { body }: RequestInit) =>
        Response.json({
          success: String(body).endsWith("=proof"),
          hostname: "localhost:3000",
          action: "code",
        }),
      );
      for (let i = 0; i < unchecked; i++)
        expect((await ask(`user${i}@example.com`, `10.0.${i}.1`)).status).toBe(200);
    });
    afterEach(() => vi.unstubAllGlobals());

    it("sends no code past the first ones until a visitor passes it", async () => {
      for (const res of [await ask("person1@example.com", "10.1.1.1"), await askWith("bad", 1)]) {
        expect(res.status).toBe(429);
        expect((await res.json()).error).toMatchObject({
          code: "human_check",
          message: expect.stringContaining("continue with Google"),
          check: { siteKey: "site-key", action: "code" },
        });
      }
      expect(fakeAuth.sent).toHaveLength(unchecked);
      expect((await askWith("proof", 1)).status).toBe(200);
      expect(fakeAuth.sent.at(-1)?.email).toBe("person1@example.com");
    });

    it("still stops everybody at the day's emails, and an email that failed isn't one of them", async () => {
      fakeAuth.failNext("signInWithOtp", new AuthRetryableFetchError("fetch failed", 0));
      expect((await askWith("proof", 0)).status).toBe(502);
      for (let n = 1; n <= most - unchecked; n++)
        expect((await askWith("proof", n)).status).toBe(200);
      const res = await askWith("proof", 100);
      expect(res.status).toBe(429);
      expect((await res.json()).error).toMatchObject({
        code: "rate_limited",
        message: expect.stringContaining("Email sign-in is full for today"),
      });
      expect(fakeAuth.sent).toHaveLength(most);
    });
  });

  it("answers 429 with Retry-After once the address is over its hourly limit", async () => {
    freezeClock();
    for (let i = 0; i < 5; i++)
      expect((await ask("ada@example.com", `10.0.0.${i}`)).status).toBe(200);
    const res = await ask("ada@example.com", "10.0.0.99");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "rate_limited" } });
    expect(fakeAuth.sent).toHaveLength(5);
  });

  it("limits codes per IP across addresses", async () => {
    freezeClock();
    for (let i = 0; i < 10; i++)
      expect((await ask(`user${i}@example.com`, "10.1.1.1")).status).toBe(200);
    expect((await ask("one-more@example.com", "10.1.1.1")).status).toBe(429);
  });
});

describe("POST /api/auth/verify", () => {
  it("signs in, sets the session cookie and returns the user, never cached", async () => {
    await ask("Ada@Example.com");
    const res = await check("ada@example.com", fakeAuth.lastCode());

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Set-Cookie")).toMatch(/^otto_si=\w+;/);
    expect(await res.json()).toMatchObject({
      ok: true,
      user: { email: "ada@example.com", plan: "free" },
    });
    expect(cookieJar.get(AUTH_COOKIE)?.value).not.toBe("");
    await expect(getCurrentUser()).resolves.toMatchObject({ email: "ada@example.com" });
  });

  it("carries what /api/me says about the same person, so the form asks nothing more", async () => {
    freezeClock();
    await ask("ada@example.com");
    const body = await (await check("ada@example.com", fakeAuth.lastCode())).json();
    expect(body.me.user).toEqual(body.user);
    expect({ ok: true, ...body.me }).toEqual(await (await whoAmI()).json());
  });

  it("still signs in when the account data can't be read, and leaves it to the form", async () => {
    vi.mocked(mePayload).mockRejectedValueOnce(new Error("no database"));
    await ask("ada@example.com");
    const res = await check("ada@example.com", fakeAuth.lastCode());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      user: expect.objectContaining({ email: "ada@example.com" }),
    });
    await expect(getCurrentUser()).resolves.toMatchObject({ email: "ada@example.com" });
  });

  it("reuses the account on later sign-ins", async () => {
    await ask("ada@example.com");
    const first = (await (await check("ada@example.com", fakeAuth.lastCode())).json()) as {
      user: { id: string };
    };
    cookieJar.clear();
    await ask("ADA@example.com");
    const second = (await (await check("ada@example.com", fakeAuth.lastCode())).json()) as {
      user: { id: string };
    };
    expect(second.user.id).toBe(first.user.id);
  });

  it("answers a wrong or used code with 400 and a plain message, and sets no cookie", async () => {
    await ask("ada@example.com");
    const code = fakeAuth.lastCode();
    const res = await check("ada@example.com", wrong(code));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: {
        code: "bad_request",
        message: "That code didn't work or has expired. Check the email or ask for a new one.",
      },
    });
    expect(cookieJar.get(AUTH_COOKIE)).toBeUndefined();

    expect((await check("ada@example.com", code)).status).toBe(200);
    cookieJar.clear();
    expect((await check("ada@example.com", code)).status).toBe(400);
  });

  it("asks for the 6-digit code when the body is malformed", async () => {
    const res = await check("ada@example.com", "12a");
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: { code: "bad_request", message: "Enter the 6-digit code from the email." },
    });
  });

  it("limits guesses per IP", async () => {
    freezeClock();
    for (let i = 0; i < 30; i++) {
      expect((await check(`user${i % 3}@example.com`, "123456", "192.0.2.9")).status).toBe(400);
    }
    const res = await check("ada@example.com", "123456", "192.0.2.9");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
  });

  it("counts one IPv6 network as one visitor, for codes and guesses", async () => {
    freezeClock();
    for (let i = 1; i <= 10; i++) {
      expect((await ask(`user${i}@example.com`, `2001:db8:1:2::${i}`)).status).toBe(200);
    }
    expect((await ask("ada@example.com", "2001:db8:1:2::99")).status).toBe(429);
    expect((await ask("ada@example.com", "2001:db8:1:3::1")).status).toBe(200);

    resetBurstLimitsForTests();
    for (let i = 1; i <= 30; i++) {
      const guess = await check(`user${i % 3}@example.com`, "000000", `2001:db8:1:2::${i}`);
      expect(guess.status).toBe(400);
    }
    expect((await check("ada@example.com", "000000", "2001:db8:1:2::99")).status).toBe(429);
  });

  it("limits guesses per address, from any IP", async () => {
    freezeClock();
    await ask("ada@example.com");
    for (let i = 0; i < 10; i++) {
      expect((await check("ada@example.com", "000000", `198.51.100.${i}`)).status).toBe(400);
    }
    expect((await check("ada@example.com", fakeAuth.lastCode(), "198.51.100.200")).status).toBe(
      429,
    );
  });

  it("answers 500 when Supabase can't check the code", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeAuth.failNext("verifyOtp", new AuthRetryableFetchError("fetch failed", 0));
    const res = await check("ada@example.com", "123456");
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: { code: "server_error" } });
  });

  it("says sign-in isn't set up when Supabase isn't configured", async () => {
    fakeAuth.setConfigured(false);
    const res = await check("ada@example.com", "123456");
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: { code: "auth_unavailable" } });
  });
});

describe("POST /api/auth/logout", () => {
  const logoutRequest = (headers: Record<string, string> = {}) =>
    new Request("http://localhost/api/auth/logout", { method: "POST", headers });

  async function signedIn(): Promise<string> {
    await ask("ada@example.com");
    await check("ada@example.com", fakeAuth.lastCode());
    await expect(getCurrentUser()).resolves.toMatchObject({ email: "ada@example.com" });
    return cookieJar.get(AUTH_COOKIE)?.value ?? "";
  }

  it("expires the session cookie and ends the session behind it", async () => {
    const token = await signedIn();

    const res = await logout(logoutRequest({ "sec-fetch-site": "same-origin" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(cookieJar.get(AUTH_COOKIE)).toMatchObject({
      value: "",
      maxAge: 0,
      path: "/",
      httpOnly: true,
    });

    cookieJar.set(AUTH_COOKIE, token);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("still clears the cookie when Supabase can't be reached", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await signedIn();
    fakeAuth.failNext("signOut", new AuthRetryableFetchError("fetch failed", 0));
    const res = await logout(logoutRequest());
    expect(res.status).toBe(200);
    expect(cookieJar.get(AUTH_COOKIE)).toMatchObject({ value: "", maxAge: 0 });
  });

  it("succeeds without a session, and without Supabase", async () => {
    expect((await logout(logoutRequest())).status).toBe(200);
    fakeAuth.setConfigured(false);
    const res = await logout(logoutRequest());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("ignores a sign-out another website's page sent", async () => {
    const token = await signedIn();

    const fromElsewhere: Record<string, string>[] = [
      { "sec-fetch-site": "cross-site" },
      { origin: "https://evil.example" },
    ];
    for (const headers of fromElsewhere) {
      const res = await logout(logoutRequest(headers));
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({ ok: false, error: { code: "forbidden" } });
    }
    expect(cookieJar.get(AUTH_COOKIE)?.value).toBe(token);
    await expect(getCurrentUser()).resolves.toMatchObject({ email: "ada@example.com" });
  });
});
