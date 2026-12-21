import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { matchCache, matchEvents } from "@/db/schema";
import type { ApiErrorBody, GuestJobsResponse } from "@/lib/api/types";
import { cookieJar, jsonRequest, resetDb } from "@/features/auth/lib/test-helpers";
import { GUEST_JOBS_LIMITS } from "@/features/jobs/lib/feed/guest";
import type { RawJob } from "@/features/jobs/lib/feed/parsers";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const DAY = 24 * 60 * 60 * 1_000;

const PROFILE = {
  skills: ["TypeScript", "Node.js", "PostgreSQL", "React", "Go"],
  titles: ["Software Engineer"],
  years: 4,
};

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Backend Engineer",
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: Date.now() - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: "Build services in TypeScript, Node.js and PostgreSQL on Kubernetes.",
    ...overrides,
  };
}

async function seedJobs(jobs: RawJob[]) {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(db, { source: "greenhouse", board: "acme" }, jobs, Date.now(), {
    snapshot: true,
  });
}

const ask = (body: unknown, ip?: string) => POST(jsonRequest("/api/jobs/guest", body, { ip }));

async function answer(body: unknown): Promise<GuestJobsResponse> {
  const res = await ask(body);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  return (await res.json()) as GuestJobsResponse;
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("POST /api/jobs/guest", () => {
  it("ranks real jobs for a signed-out visitor's skills, keeping nothing of theirs", async () => {
    await seedJobs([
      raw("1"),
      raw("2", { title: "Senior Frontend Engineer", text: "React and TypeScript." }),
      raw("3", { title: "Account Executive", text: "Sell with Salesforce." }),
    ]);
    const body = await answer({ profile: PROFILE, place: "anywhere" });
    expect(body.widened).toBe(false);
    expect(body.matching).toBeGreaterThanOrEqual(body.jobs.length);
    expect(body.jobs.map((job) => job.title)).toEqual([
      "Backend Engineer",
      "Senior Frontend Engineer",
    ]);
    const [first] = body.jobs;
    expect(first).toMatchObject({
      company: "Acme",
      location: "Remote - Germany",
      // Signed out: no apply link (src/features/jobs/lib/feed/paywall.ts), not even in the JSON.
      url: "",
      label: "strong",
    });
    expect(JSON.stringify(body)).not.toContain("greenhouse.io/acme/jobs");
    expect(first!.found).toBeGreaterThan(0);
    expect(first!.asked).toBeGreaterThanOrEqual(first!.found);
    // Nothing logged or cached for someone with no account.
    const db = await getDb();
    expect(await db.select().from(matchEvents)).toHaveLength(0);
    expect(await db.select().from(matchCache)).toHaveLength(0);
  });

  it("shows at most five", async () => {
    await seedJobs(
      Array.from({ length: 8 }, (_, index) =>
        raw(String(index + 1), { company: `Acme ${index + 1}` }),
      ),
    );
    const body = await answer({ profile: PROFILE, place: "anywhere" });
    expect(body.jobs).toHaveLength(5);
  });

  it("looks anywhere, and says so, when nothing is open in the visitor's country", async () => {
    await seedJobs([raw("1", { location: "Berlin, Germany", remote: false })]);
    const body = await answer({ profile: PROFILE, place: "c:JP" });
    expect(body.widened).toBe(true);
    expect(body.jobs.map((job) => job.title)).toEqual(["Backend Engineer"]);
  });

  it("answers plainly when nothing fits", async () => {
    await seedJobs([raw("1", { title: "Account Executive", text: "Sell with Salesforce." })]);
    const body = await answer({ profile: PROFILE, place: "c:US" });
    expect(body).toMatchObject({ jobs: [], widened: false });
  });

  it("takes only the derived signals, from this site", async () => {
    const bad = await ask({ profile: { ...PROFILE, years: -1 }, place: "anywhere" });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as ApiErrorBody).error.code).toBe("bad_request");
    expect((await ask({ profile: PROFILE, place: "c:ZZ" })).status).toBe(400);
    const text = await POST(
      jsonRequest(
        "/api/jobs/guest",
        { profile: PROFILE, place: "anywhere" },
        {
          contentType: "text/plain",
        },
      ),
    );
    expect(text.status).toBe(415);
  });

  it("limits how often one device asks", async () => {
    await seedJobs([raw("1")]);
    for (let i = 0; i < GUEST_JOBS_LIMITS.perDevicePerHour; i++) {
      expect((await ask({ profile: PROFILE, place: "anywhere" })).status).toBe(200);
    }
    const limited = await ask({ profile: PROFILE, place: "anywhere" });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
  });
});
