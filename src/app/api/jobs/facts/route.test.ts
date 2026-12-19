import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { cookieJar, resetDb, signInAs } from "@/lib/auth/test-helpers";
import { resetBoardData } from "@/lib/board/data";
import type { JobFactsResponse } from "@/lib/board/facts";
import { rebuildMatchIndex } from "@/lib/job-feed/match-index";
import type { RawJob } from "@/lib/job-feed/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/lib/job-feed/store";
import { GET as board } from "../../board/route";
import { GET } from "./route";

vi.mock("next/headers", async () => (await import("@/lib/auth/test-helpers")).nextHeadersMock);

const POST: RawJob = {
  externalId: "1",
  company: "Acme",
  title: "Backend Engineer",
  location: "Remote - Germany",
  remote: true,
  employmentType: "full_time",
  postedAt: Date.now() - 12 * 60 * 60 * 1_000,
  validThrough: null,
  url: "https://job-boards.greenhouse.io/acme/jobs/1",
  text: "Build services in TypeScript, Node.js and PostgreSQL. Salary: $120,000 - $150,000 a year.",
};

async function ask(query: string) {
  const res = await GET(new Request(`http://localhost/api/jobs/facts?${query}`));
  expect(res.headers.get("cache-control")).toBe("no-store");
  const text = await res.text();
  return { status: res.status, body: JSON.parse(text) as JobFactsResponse, text };
}

describe("GET /api/jobs/facts", () => {
  let id = "";
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
    resetBoardData();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(db, { source: "greenhouse", board: "acme" }, [POST], Date.now(), {
      snapshot: true,
    });
    await refreshSkillWeights(db, Date.now());
    await rebuildMatchIndex(db, Date.now());
    id = (
      (await (await board(new Request("http://localhost/api/board"))).json()) as {
        jobs: { id: string }[];
      }
    ).jobs[0]!.id;
  });

  it("is for signed-in people only", async () => {
    expect((await ask(`id=${id}`)).status).toBe(401);
  });

  it("gives a job's facts and a company's logo, never its link", async () => {
    await signInAs();
    const { status, body, text } = await ask(`id=${id}&company=Nobody%20Inc`);
    expect(status).toBe(200);
    expect(body.jobs[id]).toMatchObject({ workplace: "remote" });
    expect(Object.keys(body.jobs[id]!).sort()).toEqual(["logo", "pay", "place", "workplace"]);
    expect(body.logos).toEqual({ "Nobody Inc": null });
    expect(text).not.toContain("greenhouse");
  });

  it("refuses ids that aren't jobs and more than 40 at once", async () => {
    await signInAs();
    expect((await ask("id=nope")).status).toBe(400);
    const many = Array.from({ length: 41 }, (_, i) => `company=c${i}`).join("&");
    expect((await ask(many)).status).toBe(400);
  });
});
