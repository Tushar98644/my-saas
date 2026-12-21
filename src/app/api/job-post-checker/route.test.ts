import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import type { RawJob } from "@/features/jobs/lib/feed/parsers";
import {
  POST_CHECK_LIMITS,
  type JobPostCheckResponse,
} from "@/features/jobs/lib/feed/post-check-types";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { HOUR_MS } from "@/lib/time";
import { POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
// unstable_cache needs Next's server, and each test seeds its own jobs, so every check reads them.
vi.mock("@/features/jobs/lib/feed/public-cache", () => ({
  cachedForDay: <Args extends unknown[], Result>(
    _name: string,
    load: (...args: Args) => Promise<Result>,
  ) => load,
}));

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const IP = "203.0.113.9";
const STACK = "Build services in Go and PostgreSQL on Kubernetes.";
const SECRET_COMPANY = "Zebracorp";

function raw(n: number, title = "Backend Engineer"): RawJob {
  const asked = n % 4 === 0 ? "" : ` You have ${n % 6} years of experience.`;
  return {
    externalId: `${title}-${n}`,
    company: SECRET_COMPANY,
    title,
    location: `Remote - Region ${n}`,
    remote: true,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/zebracorp/jobs/${title.length}${n}`,
    // A word of its own (numbers don't count), so no save takes one post for a copy of another.
    text: `${STACK}${asked} Secret post line ${n}, ref job${n}.`,
  };
}

async function seed(count: number, title?: string) {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "zebracorp", company: SECRET_COMPANY }]);
  const jobs = Array.from({ length: count }, (_, n) => raw(n + 1, title));
  await saveJobs(db, { source: "greenhouse", board: "zebracorp" }, jobs, NOW, { snapshot: true });
}

function request(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/job-post-checker", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": IP, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function check(body: unknown): Promise<JobPostCheckResponse> {
  const res = await POST(request(body));
  expect(res.status).toBe(200);
  return (await res.json()) as JobPostCheckResponse;
}

describe("POST /api/job-post-checker", () => {
  beforeEach(resetDb);

  it("compares a post's years and skills with similar open posts, in numbers only", async () => {
    await seed(POST_CHECK_LIMITS.minSimilar + 2);
    const res = await POST(
      request({ title: "Backend Engineer", post: "Go services. At least 5 years of experience." }),
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(text).not.toContain(SECRET_COMPANY);
    expect(text).not.toContain("Secret post line");
    expect(text).not.toContain("greenhouse");
    const body = JSON.parse(text) as JobPostCheckResponse;
    expect(body.read).toEqual({ family: "engineering", level: "mid", asked: 5, skills: 1 });
    expect(body.check).toMatchObject({
      family: "engineering",
      level: "mid",
      similar: POST_CHECK_LIMITS.minSimilar + 2,
      years: { atLeastAsked: expect.any(Number) },
    });
    expect(body.check?.skills).toEqual(
      expect.arrayContaining([
        { name: "Go", share: 100, named: true },
        { name: "PostgreSQL", share: 100, named: false },
      ]),
    );
  });

  it("says there aren't enough similar posts instead of giving numbers", async () => {
    await seed(POST_CHECK_LIMITS.minSimilar - 1);
    const body = await check({ title: "Backend Engineer", post: STACK });
    expect(body.check).toEqual({
      family: "engineering",
      level: "mid",
      similar: null,
      years: null,
      skills: [],
    });
  });

  it("compares with the family and level picked over the ones read from the title", async () => {
    await seed(POST_CHECK_LIMITS.minSimilar, "Senior Backend Engineer");
    const body = await check({ title: "Platform wizard", level: "senior", family: "engineering" });
    expect(body.check).toMatchObject({ family: "engineering", level: "senior", similar: 30 });
  });

  it("asks for a family when the title names no kind of role", async () => {
    const body = await check({ title: "Wizard", post: "Make magic happen." });
    expect(body).toMatchObject({ ok: true, read: { family: null }, check: null });
  });

  it("turns away a bad request, a form post and another website", async () => {
    expect((await POST(request({ title: "" }))).status).toBe(400);
    expect((await POST(request("{"))).status).toBe(400);
    expect(
      (await POST(request({ title: "Designer" }, { "content-type": "text/plain" }))).status,
    ).toBe(415);
    expect(
      (await POST(request({ title: "Designer" }, { "sec-fetch-site": "cross-site" }))).status,
    ).toBe(403);
  });

  it("limits checks per network", async () => {
    const db = await getDb();
    await db.insert(rateLimits).values({
      key: `job-post-checker:ip:${IP}`,
      windowStart: Math.floor(Date.now() / HOUR_MS) * HOUR_MS,
      count: POST_CHECK_LIMITS.checksPerHour,
    });
    const res = await POST(request({ title: "Designer" }));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(
      (await POST(request({ title: "Designer" }, { "x-forwarded-for": "198.51.100.4" }))).status,
    ).toBe(200);
  });
});
