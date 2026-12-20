import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/lib/auth/test-helpers";
import { OPENING_CHARS } from "@/lib/job-feed/paywall";
import { saveJobs, syncBoards } from "@/lib/job-feed/store";
import { storedJobIds } from "@/lib/job-feed/test-fixtures";
import { GREENHOUSE_JOB } from "@/lib/jobs/test-fixtures";
import { fakeNet } from "@/lib/jobs/test-network";
import { GET } from "./route";

vi.mock("next/headers", async () => (await import("@/lib/auth/test-helpers")).nextHeadersMock);
vi.mock("node:dns", async (importOriginal) =>
  (await import("@/lib/jobs/test-network")).dnsMock(await importOriginal()),
);
vi.mock(
  "@/lib/jobs/transport",
  async () => (await import("@/lib/jobs/test-network")).transportMock,
);

const BOARD_API =
  "https://boards-api.greenhouse.io/v1/boards/gitlab/jobs/8638232002?questions=true";

async function seedJob(): Promise<string> {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "gitlab", company: "GitLab" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "gitlab" },
    [
      {
        externalId: "8638232002",
        company: "GitLab",
        title: "Senior Backend Engineer",
        location: "Remote, United States",
        remote: true,
        employmentType: "full_time",
        postedAt: Date.now() - 24 * 60 * 60 * 1_000,
        validThrough: null,
        url: "https://job-boards.greenhouse.io/gitlab/jobs/8638232002",
        text: "Build services in Go and PostgreSQL.",
      },
    ],
    Date.now(),
    { snapshot: true },
  );
  const [row] = await storedJobIds(db);
  return row!.id;
}

const open = (id: string) =>
  GET(new Request(`http://localhost/api/board/${id}/post`), { params: Promise.resolve({ id }) });

describe("GET /api/board/[id]/post", () => {
  beforeEach(async () => {
    await resetDb();
    fakeNet.reset();
    fakeNet.resolve("boards-api.greenhouse.io", "93.184.216.34");
  });
  afterEach(() => vi.restoreAllMocks());

  it("gives only the first lines of the description, without the apply link or the source", async () => {
    const id = await seedJob();
    fakeNet.json(BOARD_API, GREENHOUSE_JOB);
    const res = await open(id);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=86400");
    const body = (await res.json()) as { text: string; cut: boolean };
    expect(body.cut).toBe(true);
    expect(body.text.length).toBeLessThanOrEqual(OPENING_CHARS + 1);
    expect(JSON.stringify(body)).not.toContain("Salary range");
    expect(Object.keys(body).sort()).toEqual(["cut", "ok", "text"]);
    expect(JSON.stringify(body)).not.toContain("greenhouse");
  });

  it("asks a board that didn't answer again within the hour, and knows no made-up job", async () => {
    const id = await seedJob();
    expect((await open(id)).headers.get("cache-control")).toContain("s-maxage=3600");
    expect((await open("not-a-job")).status).toBe(404);
  });
});
