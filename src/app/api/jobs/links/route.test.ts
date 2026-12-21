import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { storedJobIds } from "@/features/jobs/lib/feed/test-fixtures";
import { GET } from "./route";

const MAX_LINK_IDS = 100;
type JobLinksResponse = { ok: true; links: Record<string, string> };

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const URL_OF = (id: string) => `https://job-boards.greenhouse.io/gitlab/jobs/${id}`;

async function seedJobs(): Promise<string[]> {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "gitlab", company: "GitLab" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "gitlab" },
    ["1", "2"].map((externalId) => ({
      externalId,
      company: "GitLab",
      title: `Engineer ${externalId}`,
      location: "Remote",
      remote: true,
      employmentType: "full_time" as const,
      postedAt: Date.now() - 24 * 60 * 60 * 1_000,
      validThrough: null,
      url: URL_OF(externalId),
      text: "Build services in Go.",
    })),
    Date.now(),
    { snapshot: true },
  );
  return (await storedJobIds(db)).map((row) => row.id);
}

const ask = (ids: readonly string[]) =>
  GET(new Request(`http://localhost/api/jobs/links?ids=${ids.join(",")}`));

describe("GET /api/jobs/links", () => {
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
  });

  it("gives a Pro member the apply links of the rows a public page printed without them", async () => {
    const ids = await seedJobs();
    const user = await signInAs();
    const free = await ask(ids);
    expect(free.status).toBe(402);
    expect(await free.text()).not.toContain("greenhouse.io");

    await setPlan(user, "pro");
    const res = await ask([...ids, "not-a-job"]);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as JobLinksResponse;
    expect(Object.values(body.links).sort()).toEqual([URL_OF("1"), URL_OF("2")]);
    expect(Object.keys(body.links).sort()).toEqual([...ids].sort());
  });

  it("needs a sign-in and a sensible number of ids", async () => {
    const ids = await seedJobs();
    expect((await ask(ids)).status).toBe(401);
    await setPlan(await signInAs(), "pro");
    expect((await ask([])).status).toBe(400);
    expect((await ask(Array.from({ length: MAX_LINK_IDS + 1 }, () => ids[0]!))).status).toBe(400);
  });
});
