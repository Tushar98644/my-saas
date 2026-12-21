import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { resetBoardData } from "@/features/board/lib/data";
import { localStore, publishFacts, REMOVALS_KEY } from "@/features/companies/lib/facts/store";
import { rebuildMatchIndex } from "@/features/jobs/lib/feed/match-index";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { resetJobFiles } from "@/features/jobs/lib/files/read";
import { localSink } from "@/features/jobs/lib/files/sink";
import { GET as getCompany } from "../route";
import { GET } from "./route";

vi.mock("next/headers", async () => ({
  ...(await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
  headers: async () => new Headers({ "user-agent": "vitest" }),
}));

const NOW = Date.now();
const people = [
  {
    name: "Ada Lovelace",
    role: "Co-founder and CEO",
    profile: "https://www.linkedin.com/in/ada-l",
  },
  { name: "Grace Hopper", role: "Co-founder" },
];
let dir = "";

const context = (slug: string) => ({ params: Promise.resolve({ slug }) });
const founders = async (slug = "acme") => {
  const res = await GET(
    new Request(`http://localhost/api/board/companies/${slug}/founders`),
    context(slug),
  );
  return { res, text: await res.text() };
};
const company = async () => {
  const res = await getCompany(
    new Request("http://localhost/api/board/companies/acme"),
    context("acme"),
  );
  return { res, text: await res.text() };
};
const setRemovals = async (value: string | null) => {
  if (value === null) await rm(path.join(dir, "private", REMOVALS_KEY), { force: true });
  else await localStore(dir).put("private", REMOVALS_KEY, Buffer.from(value));
  resetJobFiles();
};

beforeAll(async () => {
  await resetDb();
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "acme" },
    [
      {
        externalId: "1",
        company: "Acme",
        title: "Backend Engineer",
        location: "Berlin, Germany",
        remote: false,
        employmentType: "full_time",
        postedAt: NOW - 3_600_000,
        validThrough: null,
        url: "https://job-boards.greenhouse.io/acme/jobs/1",
        text: "Build services in Go and PostgreSQL.",
      },
    ],
    NOW,
    { snapshot: true },
  );
  await refreshSkillWeights(db, NOW);
  await rebuildMatchIndex(db, NOW);
  dir = await mkdtemp(path.join(os.tmpdir(), "founders-"));
  await exportJobFiles(db, localSink(dir), { now: NOW, run: "founders" });
  await publishFacts(
    localStore(dir),
    new Map([
      [
        "acme",
        {
          at: NOW,
          domain: "acme.com",
          about: { summary: "Rocket maker", founded: 2012 },
          founders: people,
          sources: { summary: "Q1" },
        },
      ],
    ]),
  );
  process.env.JOBS_FROM_FILES = "1";
  process.env.JOB_FILES_DIR = dir;
});
afterAll(async () => {
  delete process.env.JOBS_FROM_FILES;
  delete process.env.JOB_FILES_DIR;
  resetJobFiles();
  resetBoardData();
  await rm(dir, { recursive: true, force: true });
});
beforeEach(async () => {
  cookieJar.clear();
  await setRemovals(null);
});

function expectLocked(text: string, count: number) {
  expect(JSON.parse(text)).toEqual({ ok: true, founders: { locked: true, count } });
}

describe("GET /api/board/companies/[slug]/founders", () => {
  it("gives signed-out visitors and Free accounts the number only, and never a cacheable answer", async () => {
    const guest = await founders();
    expectLocked(guest.text, 2);
    expect(guest.res.headers.get("cache-control")).toBe("no-store");
    await signInAs("free@example.com");
    const free = await founders();
    expectLocked(free.text, 2);
    expect(free.res.headers.get("cache-control")).toBe("no-store");
  });

  it("gives Pro the people, uncached", async () => {
    await setPlan(await signInAs("pro@example.com"), "pro");
    const pro = await founders();
    expect(JSON.parse(pro.text)).toEqual({ ok: true, founders: { locked: false, people } });
    expect(pro.res.headers.get("cache-control")).toBe("no-store");
  });

  it("keeps names out of the company's own cached answer, whoever asks", async () => {
    await setPlan(await signInAs("pro2@example.com"), "pro");
    const { res, text } = await company();
    expect(res.headers.get("cache-control")).toContain("s-maxage=900");
    expect(JSON.parse(text)).toMatchObject({
      about: { summary: "Rocket maker", founded: 2012 },
      founders: { locked: true, count: 2 },
    });
    for (const secret of ["Lovelace", "Hopper", "linkedin", "Q1", "sources"])
      expect(text).not.toContain(secret);
  });

  it("obeys the removal list, and shows nothing when the list can't be read", async () => {
    await setPlan(await signInAs("pro3@example.com"), "pro");
    await setRemovals(
      JSON.stringify({ companies: [], people: [{ name: "Ada Lovelace", slug: "acme" }] }),
    );
    expect(JSON.parse((await founders()).text).founders.people).toEqual([people[1]]);
    expect(JSON.parse((await company()).text).founders).toEqual({ locked: true, count: 1 });
    for (const list of [JSON.stringify({ companies: ["acme"], people: [] }), "{broken"]) {
      await setRemovals(list);
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      expect((await founders()).text).not.toContain("Hopper");
      const answer = JSON.parse((await company()).text);
      expect(answer.jobs).toBe(1);
      expect(answer).not.toHaveProperty("founders");
      expect(answer).not.toHaveProperty("about");
    }
  });
});
