import { eq } from "drizzle-orm";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { billingLog, usage as usageRows, users } from "@/db/schema";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import type { ApiSeeds } from "@/lib/api/seeds";
import { resetEnvForTests } from "@/lib/env";
import { REQUEST_PATH_HEADER } from "@/lib/request-path";

const request = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", async () => ({
  ...(await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
  headers: async () => request.headers,
}));
vi.mock("@/features/dashboard/components/app-shell", () => ({ AppShell: () => null }));
vi.mock("@/features/billing/lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/billing/lib")>()),
  billingMode: () => "mock",
}));
const usage = vi.hoisted(() => ({ fails: false }));
vi.mock("@/features/billing/lib/usage/usage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/billing/lib/usage/usage")>();
  return {
    ...actual,
    getUsageState: async (...args: Parameters<typeof actual.getUsageState>) => {
      if (usage.fails) throw new Error("usage table unavailable");
      return actual.getUsageState(...args);
    },
  };
});

const { consumeUsage } = await import("@/features/billing/lib/usage/usage");
const { default: DashboardLayout } = await import("./layout");
const { GET } = await import("@/app/api/me/route");

type ShellProps = { initialUser: SessionUser; initialMe: unknown; seeds?: ApiSeeds };

// The shell sits inside the messages provider.
async function shellProps(): Promise<ShellProps> {
  const tree = (await DashboardLayout({ children: null })) as ReactElement<{
    children: ReactElement<ShellProps>;
  }>;
  return tree.props.children.props;
}

beforeEach(async () => {
  vi.restoreAllMocks();
  await resetDb();
  cookieJar.clear();
  usage.fails = false;
  request.headers = new Headers();
});

async function redirectFor(asked?: string): Promise<string> {
  request.headers = new Headers(asked === undefined ? {} : { [REQUEST_PATH_HEADER]: asked });
  const failure: unknown = await DashboardLayout({ children: null }).then(
    () => null,
    (error: unknown) => error,
  );
  const digest = (failure as { digest?: string } | null)?.digest ?? "";
  const url = digest.split(";").find((part) => part.startsWith("/api/auth/expired"));
  return url ?? "";
}

describe("the dashboard layout", () => {
  it("hands the shell the answer GET /api/me would give, so the browser needn't ask", async () => {
    await signInAs("ada@example.com");
    const { initialUser, initialMe } = await shellProps();
    const { ok, ...answer } = await (await GET()).json();
    expect(ok).toBe(true);
    expect(initialMe).toEqual(answer);
    expect(initialUser).toEqual(answer.user);
  });

  it("counts this period's allowance and top-ups as GET /api/me does, and nothing older", async () => {
    vi.stubEnv("DODO_TOPUP_PRODUCT_ID", "pdt_TopupCredit00000001");
    resetEnvForTests();
    const user = await setPlan(await signInAs("ada@example.com"), "pro");
    const db = await getDb();
    await db.update(users).set({ creditCents: 700 }).where(eq(users.id, user.id));
    const { period } = await consumeUsage(user, "tailor");
    expect(period.resetsAt).toBeGreaterThan(Date.now());
    await db
      .insert(usageRows)
      .values({ subject: user.id, feature: "tailor", period: "2020-01", count: 9 });
    const topup = { kind: "topup" as const, userId: user.id, ref: "1088 USD", cents: 1000 };
    await db.insert(billingLog).values([
      { ...topup, key: "now-1", at: Date.now() },
      { ...topup, key: "now-2", at: Date.now() },
      { ...topup, key: "old", at: 1 },
      { ...topup, key: "spent", kind: "credit_spend", at: Date.now() },
    ]);
    const { initialMe } = await shellProps();
    const { ok, ...answer } = await (await GET()).json();
    expect(ok).toBe(true);
    expect(initialMe).toEqual(answer);
    expect(initialMe).toMatchObject({
      usage: { tailor: { used: 1 } },
      billing: { credit: { balanceCents: 700, monthCents: 2000 } },
    });
    vi.unstubAllEnvs();
    resetEnvForTests();
  });

  it("hands the shell the page's reads on a full page load only, not on a client navigation", async () => {
    await signInAs("ada@example.com");
    request.headers = new Headers({
      "sec-fetch-dest": "document",
      [REQUEST_PATH_HEADER]: "/dashboard",
    });
    const { seeds } = await shellProps();
    expect(Object.keys(seeds ?? {})).toContain("applications");
    expect(await seeds?.applications).toMatchObject({ ok: true });

    request.headers = new Headers({
      "sec-fetch-dest": "empty",
      [REQUEST_PATH_HEADER]: "/dashboard",
    });
    expect((await shellProps()).seeds).toBeUndefined();
  });

  it("leaves the answer to the browser when it can't be built, and still renders", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const user = await signInAs("ada@example.com");
    usage.fails = true;
    const { initialUser, initialMe } = await shellProps();
    expect(initialMe).toBeNull();
    expect(initialUser.id).toBe(user.id);
  });

  it("sends a visitor without a session through /api/auth/expired", async () => {
    await expect(DashboardLayout({ children: null })).rejects.toMatchObject({
      digest: expect.stringContaining("/api/auth/expired?next=%2Fdashboard"),
    });
  });

  it("brings them back to the page and query they asked for, after sign-in", async () => {
    expect(await redirectFor("/dashboard/jobs?resume=r1")).toBe(
      `/api/auth/expired?next=${encodeURIComponent("/dashboard/jobs?resume=r1")}`,
    );
    expect(await redirectFor("/dashboard/jobs")).toBe(
      `/api/auth/expired?next=${encodeURIComponent("/dashboard/jobs")}`,
    );
  });

  it("falls back to Home when the asked-for page isn't a dashboard page", async () => {
    for (const asked of [
      undefined,
      "/studio",
      "https://evil.example/dashboard",
      "//evil.example",
    ]) {
      expect(await redirectFor(asked), String(asked)).toBe("/api/auth/expired?next=%2Fdashboard");
    }
  });
});
