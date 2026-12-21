import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { OPENING_CHARS } from "@/features/jobs/lib/feed/paywall";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { storedJobIds } from "@/features/jobs/lib/feed/test-fixtures";
import { GREENHOUSE_JOB } from "@/features/jobs/lib/posting/test-fixtures";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import { GET } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("node:dns", async (importOriginal) =>
  (await import("@/features/jobs/lib/posting/test-network")).dnsMock(await importOriginal()),
);
vi.mock(
  "@/features/jobs/lib/posting/transport",
  async () => (await import("@/features/jobs/lib/posting/test-network")).transportMock,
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

  it("gives nothing of a job too old for the board", async () => {
    const id = await seedJob();
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 91 * 24 * 60 * 60 * 1_000);
    expect((await open(id)).status).toBe(404);
  });
});
