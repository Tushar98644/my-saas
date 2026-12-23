import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, jsonRequest, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { DAY_MS } from "@/lib/time";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { ipBucket } from "@/lib/http";
import { resetBurstLimitsForTests } from "@/lib/limits/burst-limit";
import { limitTool } from "./limits";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const outage = vi.hoisted(() => ({ on: false }));
vi.mock("@/lib/limits/rate-limit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/limits/rate-limit")>();
  return {
    ...actual,
    limitsBeside: (...args: Parameters<typeof actual.limitsBeside>) =>
      outage.on ? Promise.reject(new Error("database down")) : actual.limitsBeside(...args),
  };
});

const NOW = Date.UTC(2026, 10, 7, 12, 30, 0) + 7;
const request = (ip = "203.0.113.7") => jsonRequest("/api/test", {}, { ip });

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  outage.on = false;
  resetBurstLimitsForTests();
  await resetDb();
  cookieJar.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("limitTool", () => {
  const use = (ip?: string, together = 50) =>
    limitTool(request(ip), "check", { limits: { signedOut: 3, free: 4, pro: 6, together } });

  it("lets one address through up to its number, then says when, and that an account gets more", async () => {
    for (let i = 0; i < 3; i++) expect(await use()).toBeNull();
    const refused = await use();
    expect(refused?.status).toBe(429);
    expect(await refused?.text()).toContain(
      "without an account. Sign in for free to go on, or try",
    );
    expect(refused?.headers.get("retry-after")).toBe(
      String(Math.ceil((DAY_MS - (NOW % DAY_MS)) / 1000)),
    );
    expect(await use("198.51.100.1")).toBeNull();
  });

  it("counts an IPv6 network by its /64", async () => {
    for (let i = 1; i <= 3; i++) expect(await use(`2001:db8:abcd:12::${i}`)).toBeNull();
    expect((await use("2001:db8:abcd:12::99"))?.status).toBe(429);
  });

  it("counts an account by itself, up to its plan's number, whatever its address used", async () => {
    for (let i = 0; i < 4; i++) await use();
    await signInAs();
    for (let i = 0; i < 4; i++) expect(await use()).toBeNull();
    expect(await (await use())?.text()).toContain("That's all for today. Try again in");
    await (await getDb()).update(users).set({ plan: "pro" });
    expect(await use("198.51.100.9")).toBeNull();
    expect((await use())?.status).toBe(429);
  });

  it("stops everybody together at the day's total, whatever addresses they come from", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (let n = 1; n <= 4; n++) expect(await use(`198.51.100.${n}`, 4)).toBeNull();
    const refused = await use("198.51.100.5", 4);
    expect(refused?.status).toBe(429);
    expect(await refused?.text()).toContain("Sign in to keep going");
  });

  it("lets a few requests a minute through when the database is down", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    outage.on = true;
    for (let i = 0; i < 5; i++) expect(await use()).toBeNull();
    const refused = await use();
    expect(refused?.status).toBe(429);
    expect(await refused?.text()).toContain("a lot at once. Try again in 1 minute");
    expect(JSON.stringify(warn.mock.calls)).toContain("tool.rate_limit_unavailable");
    expect(JSON.stringify(warn.mock.calls)).not.toContain("203.0.113.7");
  });
});

describe("ipBucket", () => {
  it("keeps IPv4 addresses as they are", () => {
    expect(ipBucket("203.0.113.7")).toBe("203.0.113.7");
    expect(ipBucket("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("groups IPv6 addresses by their /64 prefix, however they're written", () => {
    expect(ipBucket("2001:db8:abcd:12:1:2:3:4")).toBe("2001:db8:abcd:12::/64");
    expect(ipBucket("2001:db8:abcd:12::99")).toBe("2001:db8:abcd:12::/64");
    expect(ipBucket("2001:0DB8:ABCD:0012:ffff::1")).toBe("2001:db8:abcd:12::/64");
    expect(ipBucket("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(ipBucket("::1")).toBe("0:0:0:0::/64");
    expect(ipBucket("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("uses anything else unchanged", () => {
    expect(ipBucket("unknown")).toBe("unknown");
    expect(ipBucket("1:2:3")).toBe("1:2:3");
    expect(ipBucket("1::2::3")).toBe("1::2::3");
    expect(ipBucket("1:2:3:4:5:6:7:8::")).toBe("1:2:3:4:5:6:7:8::");
    expect(ipBucket("2001:db8::zz")).toBe("2001:db8::zz");
  });
});
