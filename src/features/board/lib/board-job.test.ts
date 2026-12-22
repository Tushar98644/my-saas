import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { companyVisa } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { LISTS_MANIFEST } from "@/features/jobs/lib/files/job-lists";
import { versionOf } from "@/features/jobs/lib/files/layout";
import { resetJobFiles, sourceFromEnv, type FileSource } from "@/features/jobs/lib/files/read";
import { exportReadyAnswers } from "@/features/jobs/lib/files/ready-answers";
import { localSink } from "@/features/jobs/lib/files/sink";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { publicJobId } from "@/features/jobs/lib/store/codes";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobs } from "@/features/jobs/lib/test-fixtures";
import { boardJobAlone, boardJobById, type BoardResponse } from "./board";
import { ofRun, readyFile, readyKey, type ReadyAnswers } from "./ready";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const PAY = { min: 90_000, max: 110_000, currency: "USD", period: "year" as const };

const raw = (id: string, overrides: Partial<RawJob> = {}): RawJob => ({
  externalId: id,
  company: "",
  title: `Registered Nurse ${id}`,
  location: "Boston, MA, United States",
  remote: false,
  employmentType: "full_time",
  postedAt: NOW - DAY / 2,
  validThrough: null,
  url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
  text: `Care for patients with Epic and Excel. Job ${id}.`,
  pay: null,
  ...overrides,
});

describe("the board from a run's own files", () => {
  let dir = "";
  let read: string[] = [];
  const scans = () => read.filter((key) => key.endsWith("/scan.br")).length;
  const fresh = () => {
    const files = sourceFromEnv();
    read = [];
    const noted =
      (from: FileSource["pub"]): FileSource["pub"] =>
      (key, part) => {
        read.push(key);
        return from(key, part);
      };
    resetJobFiles({ pub: noted(files.pub), priv: noted(files.priv!) });
  };

  beforeAll(async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [
      { ats: "greenhouse", token: "acme", company: "Acme" },
      { ats: "lever", token: "beta", company: "Beta" },
    ]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        // Enough of them to say what is usual, and that Acme is in the US.
        ...Array.from({ length: 24 }, (_, i) =>
          raw(`p${i}`, { pay: { ...PAY, max: PAY.max + i * 1_000 } }),
        ),
        raw("plain"),
        raw("remote", { title: "Senior Backend Engineer", location: "Remote", remote: true }),
        raw("campus", { title: "Chef", location: "Main Campus", postedAt: NOW - 40 * DAY }),
        raw("pool", { title: "General Application" }),
      ],
      NOW,
      { snapshot: true },
    );
    await saveJobs(
      db,
      { source: "lever", board: "beta" },
      [
        raw("hybrid", { title: "Data Analyst", location: "Hybrid - London, UK" }),
        raw("several", { title: "Account Executive", location: "Paris, France; Berlin, Germany" }),
      ],
      NOW,
      { snapshot: true },
    );
    await db
      .insert(companyVisa)
      .values({ companyKey: "acme", h1bYear: new Date(NOW).getFullYear(), checkedAt: NOW });
    await rebuildMatchIndex(db, NOW);
    dir = await mkdtemp(path.join(os.tmpdir(), "board-job-"));
    await exportJobFiles(db, localSink(dir), { now: NOW, run: "one" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
  });
  afterAll(async () => {
    delete process.env.JOBS_FROM_FILES;
    delete process.env.JOB_FILES_DIR;
    resetJobFiles();
    await rm(dir, { recursive: true, force: true });
  });

  it("says of one job what the whole list says, from its card, and loads the list only for what the card can't", async () => {
    const db = await getDb();
    const jobs = new Map((await storedJobs(db)).map((job) => [job.ext, publicJobId(job.id)]));
    expect(jobs.size).toBe(30);
    // A pay to compare, or a place only its employer's other jobs explain.
    const needsList = (ext: string) => /^p\d/.test(ext) || ext === "campus";
    for (const [ext, id] of jobs) {
      fresh();
      const alone = await boardJobAlone(db, id, NOW);
      expect([ext, scans()]).toEqual([ext, needsList(ext) ? 1 : 0]);
      expect(alone).toEqual(await boardJobById(db, id, NOW));
      if (ext === "pool") expect(alone).toBeNull();
      else
        expect(alone).toMatchObject(
          ext === "hybrid" || ext === "several"
            ? { company: "Beta", visa: false }
            : { company: "Acme", visa: true },
        );
      if (ext === "campus") expect(alone).toMatchObject({ country: "US" });
      if (ext === "p3") expect(alone).toHaveProperty("usual");
    }
    fresh();
    expect(await boardJobAlone(db, "00000000-0000-4000-8000-000000000bb8", NOW)).toBeNull();
    expect(scans()).toBe(0);
  });

  it("holds the answer each job list page's links open with", async () => {
    const pages = { "registered-nurse/united-states": "hash 2026-12-22", "chef/canada": "moved" };
    await mkdir(path.join(dir, "private", path.dirname(LISTS_MANIFEST)), { recursive: true });
    await writeFile(path.join(dir, "private", LISTS_MANIFEST), encodeJson({ assets: [], pages }));
    resetJobFiles();
    await exportReadyAnswers(localSink(dir), { now: NOW, held: 5 });
    const answers = async (asked: string) => {
      const file = ofRun(versionOf(NOW, "one"), readyFile("board", asked));
      const bytes = await readFile(path.join(dir, "public", file)).catch(() => null);
      if (!bytes) return undefined;
      const text = brotliDecompressSync(bytes).toString();
      return (JSON.parse(text) as ReadyAnswers<BoardResponse>).answers[readyKey("board", asked)];
    };
    expect((await answers("country=US&q=registered+nurse"))?.total).toBe(25);
    expect(await answers("country=CA&q=chef")).toBeUndefined();
  });
});
