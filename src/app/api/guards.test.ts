import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { cookieJar, fakeAuth, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { deleteUserData } from "@/features/auth/lib/users";
import { getDb } from "@/db/client";
import { userSettings, users } from "@/db/schema";
import type { ApiErrorBody } from "@/lib/api/types";
import { resetEnvForTests } from "@/lib/env";

// What the routes share: sign-in, the answer to another website and to a form post, an outage, the cron secret.
// A route's own test file only covers what is its own.

vi.mock("next/headers", async () => ({
  ...(await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
  headers: async () => new Headers({ "user-agent": "vitest" }),
}));

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
type Handler = (req: Request, context: { params: Promise<Record<string, string>> }) => unknown;
type RouteModule = Partial<Record<(typeof METHODS)[number], Handler>>;

const modules = import.meta.glob<RouteModule>("./**/route.ts");
const ID = "6b0f8d4e-6f2a-4c55-9f3e-2b7a1c9d0e11";

// Open to signed-out visitors, or signed in another way (a cron secret, an extension token, a webhook signature).
const OPEN =
  /^(auth|board|calendar|check|company-alerts|cron|dev|extension|feedback|health|import|job|job-post-checker|mcp|me|start|notifications\/unsubscribe|relay)(\/|$)|^(activity|billing\/(promo|return|webhook)|draft|jobs\/(cities|guest|occupations))$/;
const NEEDS_SIGN_IN = ["board/fit GET"];

// Their answer is safe to give another site: it can't read it, and nothing changes that matters.
const OTHER_SITES_PASS = ["billing/checkout POST", "billing/portal POST"];
// Refused by asking for JSON, which a page on another site can't send without a preflight.
const JSON_ONLY = [
  "auth/google POST",
  "auth/request-code POST",
  "auth/verify POST",
  "fix POST",
  "tailor POST",
];
// Changes that take no JSON body.
const NO_JSON =
  /DELETE$|^(auth\/logout|billing\/(checkout|portal)|check|import|jobs\/saved\/\[id\]|transcribe) /;

const routes = Object.keys(modules).map((file) => file.slice(2).replace("/route.ts", ""));
const handlers = (
  await Promise.all(
    routes.map(async (route) => {
      const handled = await modules[`./${route}/route.ts`]!();
      return METHODS.flatMap((method) => {
        const handler = handled[method];
        return handler ? [{ name: `${route} ${method}`, route, method, handler }] : [];
      });
    }),
  )
).flat();
const isOpen = (name: string) => OPEN.test(name.split(" ")[0]!) && !NEEDS_SIGN_IN.includes(name);
const ACCOUNT = handlers.filter(({ name }) => !isOpen(name));
const CHANGES = handlers.filter(
  ({ name, method }) =>
    method !== "GET" &&
    (!isOpen(name) ||
      /^(activity|auth\/(google|request-code|verify)|check|company-alerts|draft|feedback|import|job|job-post-checker|jobs\/guest) /.test(
        name,
      )),
);

async function send(
  { route, method, handler }: (typeof handlers)[number],
  headers: Record<string, string> = {},
): Promise<{ status: number; error: Partial<ApiErrorBody["error"]>; cache: string | null }> {
  const url = `http://localhost/api/${route.replace(/\[(\w+)\]/g, ID)}?id=${ID}&ids=${ID}`;
  const init = { headers: { "content-type": "application/json", ...headers }, method };
  const req = new NextRequest(url, method === "GET" ? init : { ...init, body: "{}" });
  const res = (await handler(req, {
    params: Promise.resolve({ id: ID, paymentId: ID, slug: "acme" }),
  })) as Response;
  const body = await res.text();
  const error = body.startsWith("{") ? ((JSON.parse(body) as ApiErrorBody).error ?? {}) : {};
  return { status: res.status, error, cache: res.headers.get("cache-control") };
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  for (const level of ["error", "warn", "info"] as const) {
    vi.spyOn(console, level).mockImplementation(() => undefined);
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("every route", () => {
  // Each proves who calls it before it does anything, never runs in production, or gives a fixed answer, which costs
  // no more than a refusal.
  const NO_LIMIT =
    /^(cron\/|dev\/|calendar\/|billing\/return |mcp\/server-card |mcp (GET|DELETE)$)/;

  it.each(handlers.filter(({ name }) => !NO_LIMIT.test(name)))(
    "$name refuses a flood from one address",
    async (route) => {
      const headers = { "x-forwarded-for": "203.0.113.50", "sec-fetch-site": "same-origin" };
      const statuses = new Set<number>();
      // The most any of them allows a minute is 120.
      for (let i = 0; i <= 121 && !statuses.has(429); i++)
        statuses.add((await send(route, headers)).status);
      expect(statuses).toContain(429);
    },
  );
});

describe("account routes", () => {
  it.each(ACCOUNT)("$name asks a signed-out visitor to sign in", async (route) => {
    const { status, error } = await send(route);
    expect([status, error.code]).toEqual([401, "unauthorized"]);
    expect(error.message).toMatch(/sign in/i);
  });

  it.each(ACCOUNT)("$name answers 500, not signed out, while sign-in is down", async (route) => {
    await signInAs("ada@example.com");
    fakeAuth.failNext("getUser", new AuthRetryableFetchError("fetch failed at secret-host", 503));
    const { status, error, cache } = await send(route);
    expect([status, error.code]).toEqual([500, "server_error"]);
    expect(error.message).not.toContain("secret-host");
    if (route.method === "GET") expect(cache).toBe("no-store");
  });
});

describe("cron routes", () => {
  const SECRET = "cron-secret-for-tests-0123456789";
  const CRON = handlers.filter(({ route }) => route.startsWith("cron/"));

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });

  it.each(CRON)("$name refuses calls without the exact secret, or with none set", async (route) => {
    const calls = [undefined, "", `Bearer ${SECRET}x`, SECRET, `Basic ${SECRET}`].map(
      (authorization) => [SECRET, authorization] as const,
    );
    const unset = [
      [undefined, "Bearer "],
      [undefined, `Bearer ${SECRET}`],
      ["short", "Bearer short"],
    ] as const;
    for (const [secret, authorization] of [...calls, ...unset]) {
      vi.stubEnv("CRON_SECRET", secret);
      resetEnvForTests();
      const { status, error } = await send(
        route,
        authorization === undefined ? {} : { authorization },
      );
      expect([status, error.code]).toEqual([401, "unauthorized"]);
    }
  });
});

describe("changes", () => {
  const guarded = CHANGES.filter(
    ({ name }) => !OTHER_SITES_PASS.includes(name) && !JSON_ONLY.includes(name),
  );

  it.each(guarded)("$name refuses a request from another website", async (route) => {
    await signInAs("ada@example.com");
    const foreign: Record<string, string>[] = [
      { "sec-fetch-site": "cross-site" },
      { origin: "https://evil.example" },
    ];
    for (const headers of foreign) {
      const { status, error } = await send(route, headers);
      expect([status, error.code]).toEqual([403, "forbidden"]);
    }
  });

  it.each(CHANGES.filter(({ name }) => !NO_JSON.test(name)))(
    "$name refuses a form post",
    async (route) => {
      await signInAs("ada@example.com");
      const { status, error } = await send(route, { "content-type": "text/plain" });
      expect([status, error.code]).toEqual([415, "unsupported_type"]);
    },
  );
});

// The body only arrives after sign-in was checked, like a delete from another tab landing mid-save.
describe("an account deleted while its save was on its way", () => {
  const PLACE = { country: "GB", from: "device", timeZone: "Europe/London" };
  it.each([
    ["setup PUT", { step: "saved" }],
    ["setup/defaults POST", { place: PLACE }],
  ])("%s asks to sign in and writes nothing", async (name, payload) => {
    const user = await signInAs("ines@example.com");
    const { route, method, handler } = handlers.find((each) => each.name === name)!;
    const body = new ReadableStream<Uint8Array>(
      {
        async pull(controller) {
          await deleteUserData(user.id);
          controller.enqueue(new TextEncoder().encode(JSON.stringify(payload)));
          controller.close();
        },
      },
      { highWaterMark: 0 },
    );
    const headers = { "content-type": "application/json" };
    const init: RequestInit & { duplex: "half" } = { method, headers, body, duplex: "half" };
    const req = new Request(`http://localhost/api/${route}`, init);
    const res = (await handler(req, { params: Promise.resolve({}) })) as Response;
    expect([res.status, res.headers.get("cache-control")]).toEqual([401, "no-store"]);
    expect(((await res.json()) as ApiErrorBody).error).toEqual({
      code: "unauthorized",
      message: "Sign in to keep your setup.",
    });
    const db = await getDb();
    expect(await db.select().from(userSettings)).toHaveLength(0);
    expect(await db.select().from(users).where(eq(users.id, user.id))).toHaveLength(0);
  });
});
