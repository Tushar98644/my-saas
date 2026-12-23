import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { execSql } from "@/db/testing";
import {
  clearSession,
  currentUserIdHint,
  getCurrentAccount,
  getCurrentUser,
  hasSessionCookie,
  signedIn,
} from "./session";
import {
  AUTH_COOKIE,
  cookieJar,
  createUser,
  fakeAccessToken,
  fakeAuth,
  resetDb,
  setPlan,
  signInAs,
} from "./test-helpers";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Supabase takes until answer() to check the session.
function slowCheck() {
  const getUser = fakeAuth.server.getUser;
  const { promise, resolve } = Promise.withResolvers<void>();
  vi.spyOn(fakeAuth.server, "getUser").mockImplementationOnce(async () => {
    await promise;
    return getUser();
  });
  return resolve;
}

describe("getCurrentUser", () => {
  it("returns the signed-in user", async () => {
    const user = await signInAs("ada@example.com");
    await expect(getCurrentUser()).resolves.toEqual({
      id: user.id,
      email: "ada@example.com",
      plan: "free",
      planInterval: null,
      planRenewsAt: null,
      planPeriodStartsAt: null,
      planPeriodEndsAt: null,
    });
  });

  it("reads the plan from our database, not the session", async () => {
    const user = await signInAs("ada@example.com");
    const db = await getDb();
    await db.update(users).set({ plan: "pro" }).where(eq(users.id, user.id));
    await expect(getCurrentUser()).resolves.toMatchObject({ plan: "pro" });
  });

  it("brings the row's billing fields with the account, and never in the user", async () => {
    const user = await signInAs("ada@example.com");
    const db = await getDb();
    await db
      .update(users)
      .set({ planStatus: "on_hold", billingCustomerId: "cus_1", billingSubscriptionId: "sub_1" })
      .where(eq(users.id, user.id));
    const account = await getCurrentAccount();
    expect(account?.billing).toEqual({
      planStatus: "on_hold",
      billingCustomerId: "cus_1",
      billingSubscriptionId: "sub_1",
    });
    expect(account?.user).not.toHaveProperty("billingCustomerId");
  });

  it("creates our row on the first request after Supabase signs someone in", async () => {
    const user = await signInAs("ada@example.com");
    const db = await getDb();
    await db.delete(users).where(eq(users.id, user.id));
    await expect(getCurrentUser()).resolves.toMatchObject({ id: user.id, plan: "free" });
    expect(await db.select().from(users).where(eq(users.id, user.id))).toHaveLength(1);
  });

  it("returns null without a session cookie, or for one Supabase doesn't know", async () => {
    await expect(getCurrentUser()).resolves.toBeNull();
    cookieJar.set(AUTH_COOKIE, "garbage");
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("returns null once the auth user is deleted, even with a cookie that looks fine", async () => {
    const user = await signInAs("ada@example.com");
    const token = cookieJar.get(AUTH_COOKIE)?.value ?? "";
    await execSql("delete from auth.users where id = $1", [user.id]);
    fakeAuth.reset();
    cookieJar.set(AUTH_COOKIE, token);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("returns null when sign-in isn't configured", async () => {
    await signInAs("ada@example.com");
    fakeAuth.setConfigured(false);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("throws instead of signing anyone out when Supabase can't answer", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await signInAs("ada@example.com");
    fakeAuth.failNext("getUser", new AuthRetryableFetchError("fetch failed", 0));
    await expect(getCurrentUser()).rejects.toThrow("Supabase Auth is unavailable");
    expect(warn).toHaveBeenCalledWith("[warn] auth.get_user_failed", {
      reason: "AuthRetryableFetchError",
      status: 0,
      durationMs: expect.any(Number),
    });
    await expect(getCurrentUser()).resolves.toMatchObject({ email: "ada@example.com" });
  });

  it("reads our row while Supabase is still checking the session, and only once", async () => {
    const user = await signInAs("ada@example.com");
    const answer = slowCheck();
    const reads = vi.spyOn(await getDb(), "execute");

    const pending = getCurrentUser();
    await vi.waitFor(() => expect(reads).toHaveBeenCalledOnce());
    answer();
    await expect(pending).resolves.toMatchObject({ id: user.id, email: "ada@example.com" });
    expect(reads).toHaveBeenCalledOnce();
  });

  it("uses that early row only for the account Supabase confirms", async () => {
    const ada = await signInAs("ada@example.com");
    const grace = await setPlan(await createUser("grace@example.com"), "pro");
    const { data } = await fakeAuth.server.getSession();
    if (!data.session) throw new Error("expected a session");
    for (const token of [fakeAccessToken(grace.id), "not-a-jwt", "a.b.c"]) {
      vi.spyOn(fakeAuth.server, "getSession").mockResolvedValueOnce({
        data: { session: { ...data.session, access_token: token } },
        error: null,
      });
      await expect(getCurrentUser()).resolves.toMatchObject({ id: ada.id, plan: "free" });
    }
  });
});

describe("signedIn", () => {
  const LIMIT = { key: "test:user:", max: 5, windowMs: 60_000 };

  it("reads beside the session check when a call counts nothing", async () => {
    const user = await signInAs("ada@example.com");
    const answer = slowCheck();
    const reads = vi.spyOn(await getDb(), "execute");
    const pending = signedIn({ limits: async () => [] });
    await vi.waitFor(() => expect(reads).toHaveBeenCalledOnce());
    answer();
    expect((await pending)?.user.id).toBe(user.id);
    expect(reads).toHaveBeenCalledOnce();
  });

  it.each([
    ["counts", { limits: async () => [LIMIT] }],
    ["writes", { writes: true }],
    ["writes and may count", { writes: true, limits: async () => [] }],
  ])(
    "waits for the check when a call %s, and does nothing for a session that ended",
    async (_, ask) => {
      const user = await signInAs("ada@example.com");
      const token = cookieJar.get(AUTH_COOKIE)?.value ?? "";
      const reads = vi.spyOn(await getDb(), "execute");
      const answer = slowCheck();
      const pending = signedIn(ask);
      await new Promise((done) => setTimeout(done, 30));
      expect(reads).not.toHaveBeenCalled();
      answer();
      expect((await pending)?.user.id).toBe(user.id);
      expect(reads).toHaveBeenCalledOnce();

      await clearSession();
      cookieJar.set(AUTH_COOKIE, token);
      reads.mockClear();
      expect(await signedIn(ask)).toBeNull();
      expect(reads).not.toHaveBeenCalled();
    },
  );

  it("answers nobody before it says what is wrong with the request", async () => {
    const ask = { limits: () => Promise.reject(new Error("bad body")) };
    expect(await signedIn(ask)).toBeNull();
    await signInAs("ada@example.com");
    await expect(signedIn(ask)).rejects.toThrow("bad body");
  });
});

describe("currentUserIdHint", () => {
  it("reads the id from the token without asking Supabase, so it doesn't see a revoked session", async () => {
    expect(await currentUserIdHint()).toBeNull();
    const user = await signInAs("ada@example.com");
    const getUser = vi.spyOn(fakeAuth.server, "getUser");
    expect(await currentUserIdHint()).toBe(user.id);
    expect(getUser).not.toHaveBeenCalled();

    const token = cookieJar.get(AUTH_COOKIE)?.value ?? "";
    await clearSession();
    cookieJar.set(AUTH_COOKIE, token);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(await currentUserIdHint()).toBe(user.id);
  });

  it("returns null for a token Supabase never issued, or with sign-in off", async () => {
    cookieJar.set(AUTH_COOKIE, "garbage");
    expect(await currentUserIdHint()).toBeNull();
    await signInAs("ada@example.com");
    fakeAuth.setConfigured(false);
    expect(await currentUserIdHint()).toBeNull();
  });
});

describe("hasSessionCookie", () => {
  it("sees a session cookie, but not the one a Google sign-in leaves halfway", async () => {
    expect(await hasSessionCookie()).toBe(false);
    cookieJar.set(`${AUTH_COOKIE}-code-verifier`, "verifier");
    expect(await hasSessionCookie()).toBe(false);
    cookieJar.set(`${AUTH_COOKIE}.0`, "chunk");
    expect(await hasSessionCookie()).toBe(true);
  });
});

describe("clearSession", () => {
  it("ends this browser's session and expires its cookies, leaving other devices signed in", async () => {
    const user = await signInAs("ada@example.com");
    const laptop = cookieJar.get(AUTH_COOKIE)?.value ?? "";
    await signInAs("ada@example.com");
    expect(fakeAuth.activeSessions(user.id)).toBe(2);

    await clearSession();
    expect(cookieJar.get(AUTH_COOKIE)).toMatchObject({
      value: "",
      maxAge: 0,
      path: "/",
      httpOnly: true,
      sameSite: "lax",
    });
    expect(fakeAuth.activeSessions(user.id)).toBe(1);
    cookieJar.set(AUTH_COOKIE, laptop);
    await expect(getCurrentUser()).resolves.toMatchObject({ id: user.id });
  });

  it("expires stray Supabase cookies but leaves the app's own alone", async () => {
    cookieJar.set(`${AUTH_COOKIE}.0`, "chunk");
    cookieJar.set(`${AUTH_COOKIE}-code-verifier`, "verifier");
    cookieJar.set("otto_did", "device");
    cookieJar.set("otto_si", "aaaaaaaa");
    await clearSession();
    expect(cookieJar.get("otto_si")?.value ?? "").toBe("");
    expect(cookieJar.get(`${AUTH_COOKIE}.0`)).toMatchObject({ value: "", maxAge: 0 });
    expect(cookieJar.get(`${AUTH_COOKIE}-code-verifier`)).toMatchObject({ value: "", maxAge: 0 });
    expect(cookieJar.get("otto_did")?.value).toBe("device");
  });
});
