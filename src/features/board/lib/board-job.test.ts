import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { companyVisa } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { jsonFile } from "@/features/jobs/lib/files/format";
import { LISTS_MANIFEST } from "@/features/jobs/lib/files/job-lists";
import { versionOf } from "@/features/jobs/lib/files/layout";
import { resetJobFiles, sourceFromEnv, type FileSource } from "@/features/jobs/lib/files/read";
import { exportReadyAnswers, type Blocks } from "@/features/jobs/lib/files/ready-answers";
import { localSink, type FileSink, type PutMeta } from "@/features/jobs/lib/files/sink";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { publicJobId } from "@/features/jobs/lib/store/codes";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobs } from "@/features/jobs/lib/test-fixtures";
import { createSampleResume } from "@/features/resume/lib/sample";
import { boardJobAlone, boardJobById, boardPage, type BoardResponse } from "./board";
import { BOARD_FILES, type RowBlock } from "./board-file";
import { resetBoardData } from "./data";
import { jobFacts } from "./facts";
import { boardFit } from "./fit";
import { companyJobsFile, MEMBER_PAGES, memberPage } from "./member-pages";
import { boardMore } from "./more";
import { parseBoardQuery } from "./query";
import {
  companyShard,
  NEWEST_ANSWERS,
  ofRun,
  READY_SIZES,
  readyFile,
  readyKey,
  type NewestAnswers,
  type PackedParts,
  type ReadyAnswers,
} from "./ready";
import type { NameCounts } from "./suggest";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const PAY = { min: 90_000, max: 110_000, currency: "USD", period: "year" as const };

const LINES = /^Care for patients .{100,}…$/;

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
  text: `Care for patients with Epic and Excel. Job ${id}. ${"We work in small teams. ".repeat(9)}The end.`,
  pay: null,
  ...overrides,
});

describe("the board from a run's own files", () => {
  let dir = "";
  let read: string[] = [];
  const lists = () => read.filter((key) => key.endsWith(`/${BOARD_FILES.head}`)).length;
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
    resetBoardData();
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
        ...Array.from({ length: 24 }, (_, i) =>
          raw(`p${i}`, { pay: { ...PAY, max: PAY.max + i * 1_000 } }),
        ),
        raw("plain"),
        raw("remote", {
          title: "Senior Backend Engineer",
          location: "Remote - United States",
          remote: true,
        }),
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
    const needsList = (ext: string) => /^p\d/.test(ext) || ext === "campus";
    for (const [ext, id] of jobs) {
      fresh();
      const alone = await boardJobAlone(db, id, NOW);
      expect([ext, lists()]).toEqual([ext, needsList(ext) ? 1 : 0]);
      const listed = await boardJobById(db, id, NOW);
      expect(alone).toEqual(
        listed && { ...listed, first: needsList(ext) ? listed.first : undefined },
      );
      if (ext === "pool") expect(alone).toBeNull();
      else
        expect(alone).toMatchObject(
          ext === "hybrid" || ext === "several"
            ? { company: "Beta", visa: false }
            : { company: "Acme", visa: ext === "remote" },
        );
      if (ext === "campus") expect(alone).toMatchObject({ country: "US" });
      if (ext === "p3") expect(alone).toHaveProperty("usual");
    }
    fresh();
    expect(await boardJobAlone(db, "00000000-0000-4000-8000-000000000bb8", NOW)).toBeNull();
    expect(lists()).toBe(0);
  });

  const answer = async (asked: string): Promise<BoardResponse> => {
    const parsed = parseBoardQuery(new URLSearchParams(asked));
    if (!parsed.ok) throw new Error(parsed.message);
    return JSON.parse(JSON.stringify(await boardPage(await getDb(), parsed.query, NOW)));
  };

  it("sends each post's first lines with its row, says when a source has no posts, and none from an older run", async () => {
    const firstOf = async (company: string) =>
      (await answer(`company=${company}`)).jobs.map(({ first }) => first);
    fresh();
    const nurses = await firstOf("acme");
    expect(nurses).toHaveLength(20);
    for (const first of nurses) expect(first).toEqual([expect.stringMatching(LINES), true]);

    for (const [noPost, first] of [
      [true, ["", false]],
      [undefined, [expect.stringMatching(LINES), true]],
    ] as const) {
      SOURCE_INFO.lever.noPost = noPost;
      await exportJobFiles(await getDb(), localSink(dir), { now: NOW, run: "one" });
      fresh();
      expect(await firstOf("beta")).toEqual([first, first]);
    }

    const files = sourceFromEnv();
    resetJobFiles({
      ...files,
      async priv(key, part) {
        const bytes = await files.priv!(key, part);
        if (!bytes || !key.endsWith(BOARD_FILES.rows)) return bytes;
        const { opening, ...block } = decodeJson<RowBlock>(bytes);
        expect(opening).toHaveLength(block.title.length);
        return Buffer.concat([encodeJson(block), bytes], bytes.length);
      },
    });
    resetBoardData();
    expect(await firstOf("acme")).toEqual(nurses.map(() => undefined));
  });

  it("answers the same from the board's own files as from the whole scan", async () => {
    const own = path.join(dir, "private", "v", versionOf(NOW, "one"), "board");
    const asked = [
      ...["", "page=2", "sort=pay", "q=nurse", "q=nurse+boston&page=2", "where=berlin", "where=uk"],
      ...["country=US&level=senior", "pay=1", "visa=1", "company=beta", "q=nurze", "posted=24h"],
    ];
    const all = async () => {
      fresh();
      const answers = [];
      for (const each of asked) answers.push(await answer(each));
      return answers;
    };
    const quick = await all();
    expect(read.some((key) => key.endsWith("/scan.br"))).toBe(false);
    await rename(own, `${own}-away`);
    const slow = await all();
    expect(read.some((key) => key.endsWith("/scan.br"))).toBe(true);
    await rename(`${own}-away`, own);
    for (const { jobs } of quick)
      for (const job of jobs) {
        expect(job.first?.[0]).toMatch(LINES);
        delete job.first;
      }
    expect(quick).toEqual(slow);
    expect(quick[1]!.jobs.length).toBeGreaterThan(0);
  });

  it("scores jobs, finds more like one and tells a card's facts from a few columns, as from the whole scan", async () => {
    const db = await getDb();
    const own = path.join(dir, "private", "v", versionOf(NOW, "one"), "board");
    const ids = (await storedJobs(db)).map((job) => publicJobId(job.id));
    const rows = { resume: [{ data: createSampleResume() }], settings: [] };
    const known = { now: NOW, rows: { ...rows, saved: [], passes: [], kept: [] } };
    const fitOf = (plan: "free" | "pro", of: string[]) =>
      boardFit(db, { id: crypto.randomUUID(), plan }, of, known);
    const all = async () => {
      const answers = [];
      for (const ask of [
        () => fitOf("pro", ids.slice(0, 20)),
        () => fitOf("pro", ids.slice(20)),
        () => jobFacts(db, ids, ["Acme"], NOW),
        ...ids.map((id) => () => boardMore(db, id, NOW)),
      ]) {
        fresh();
        answers.push(await ask());
      }
      return answers;
    };
    const quick = await all();
    await rename(own, `${own}-away`);
    const slow = await all();
    await rename(`${own}-away`, own);
    const plain = (answer: unknown) =>
      JSON.parse(JSON.stringify(answer, (key, value) => (key === "first" ? undefined : value)));
    expect(plain(quick)).toEqual(plain(slow));
    expect(quick.flatMap((answer) => (answer && "fits" in answer ? answer.fits : []))).toHaveLength(
      ids.length - 1,
    );

    const columns = () => read.filter((key) => key.endsWith(`/${BOARD_FILES.parts}`));
    fresh();
    const nurses = (await storedJobs(db)).filter((job) => /Nurse/.test(job.title));
    const free = await fitOf("free", [publicJobId(nurses[0]!.id)]);
    expect(free).toEqual({ hasResume: true, locked: true, fits: [] });
    expect(await jobFacts(db, [], ["Acme"], NOW)).toMatchObject({ jobs: {} });
    expect(columns()).toEqual([]);
  });

  it("holds the answer each job list page's links open with, and the pages after the first", async () => {
    const pages = { "registered-nurse/united-states": "hash 2026-12-22", "chef/canada": "moved" };
    await mkdir(path.join(dir, "private", path.dirname(LISTS_MANIFEST)), { recursive: true });
    await writeFile(path.join(dir, "private", LISTS_MANIFEST), encodeJson({ assets: [], pages }));
    fresh();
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
    for (const asked of ["page=2", "country=US&page=2"]) {
      const page = await memberPage(asked, NOW);
      expect(page).toEqual(await answer(asked));
      expect(page!.jobs[0]!.first![0]).toMatch(LINES);
    }
    const beta = await memberPage("company=beta", NOW);
    expect(beta).toEqual(await answer("company=beta"));
    expect(beta!.jobs.length).toBeGreaterThan(0);
    expect(await memberPage("company=nobody", NOW)).toBeNull();
    const open = path.join(dir, "public");
    const found = (await readdir(open, { recursive: true })).filter((file) => /\.json$/.test(file));
    expect(found.length).toBeGreaterThan(10);
    for (const file of found) {
      const bytes = await readFile(path.join(open, file));
      const plain = bytes[0] === "{".charCodeAt(0) ? bytes : brotliDecompressSync(bytes);
      expect([file, plain.includes("Care for")]).toEqual([file, false]);
      expect([file, plain.includes("board?company=")]).toEqual([file, false]);
    }
    for (const asked of ["", "page=3", "country=US&page=2&pay=1", "page=11"])
      expect(await memberPage(asked, NOW)).toBeNull();
  });

  it("reads a company's first page of jobs from inside the members' pages file of a run that says where they lie", async () => {
    await exportJobFiles(await getDb(), localSink(dir), { now: NOW, run: "two" });
    fresh();
    const of = 2;
    const counts = Array.from({ length: of }, () => Promise.withResolvers<NameCounts>());
    const handed = Array.from({ length: of }, () => Promise.withResolvers<Blocks>());
    const all = <T>(given: PromiseWithResolvers<T>[]) =>
      Promise.all(given.map(({ promise }) => promise));
    const helpers: Promise<unknown>[] = [];
    const run = (at: number) =>
      exportReadyAnswers(localSink(dir), {
        now: NOW,
        held: 5,
        part: {
          at,
          of,
          exchange(mine) {
            counts[at]!.resolve(mine);
            return all(counts);
          },
          async blocks(mine) {
            handed[at]!.resolve(mine);
            return at ? [] : all(handed);
          },
          others: async () => void (await Promise.all(helpers)),
        },
      });
    process.env.COMPANY_JOBS_PACKED = "1";
    helpers.push(run(1));
    await run(0).finally(() => delete process.env.COMPANY_JOBS_PACKED);
    expect((await all(handed)).map((mine) => Object.keys(mine.jobs).length)).toEqual([1, 1]);

    const own = `v/${versionOf(NOW, "two")}`;
    // What a server from before this layout looks for: without it, the API works the answer out.
    expect(await sourceFromEnv().priv!(`${own}/${companyJobsFile("acme")}`)).toBeNull();
    fresh();
    for (const asked of ["company=acme", "company=beta", "page=2"])
      expect(await memberPage(asked, NOW)).toEqual(await answer(asked));
    expect(read.filter((key) => /board\/(pages|company)/.test(key))).toEqual(
      (["index", "pages", "pages", "pages"] as const).map((file) => `${own}/${MEMBER_PAGES[file]}`),
    );
    expect(await memberPage("company=nobody", NOW)).toBeNull();

    await exportReadyAnswers(localSink(dir), { now: NOW, held: 5 });
    expect(await memberPage("company=beta", NOW)).toBeNull();
    expect(await memberPage("company=beta", NOW)).toEqual(await answer("company=beta"));
  });

  it("finds a company's group by the number of groups the run's own list has, not this server's", async () => {
    await exportJobFiles(await getDb(), localSink(dir), { now: NOW, run: "three" });
    fresh();
    const sizes = { ...READY_SIZES, companies: 3 };
    const groups = [0, 1, 2].map((group) => {
      const here = ["acme", "beta"].filter((slug) => companyShard(slug, sizes) === group);
      const companies = Object.fromEntries(here.map((slug) => [slug, { total: group }]));
      return here.length ? jsonFile({ at: NOW, companies }) : Buffer.alloc(0);
    });
    let end = 5;
    const companies = [end, ...groups.map(({ length }) => (end += length))];
    const own = `v/${versionOf(NOW, "three")}`;
    const pages = Buffer.concat([Buffer.alloc(5), ...groups]);
    await localSink(dir).put("private", `${own}/${MEMBER_PAGES.pages}`, pages);
    const index = jsonFile({ at: NOW, searches: {}, companies });
    await localSink(dir).put("private", `${own}/${MEMBER_PAGES.index}`, index);
    for (const slug of ["acme", "beta"])
      expect(await memberPage(`company=${slug}`, NOW)).toEqual({
        total: companyShard(slug, sizes),
      });
  });

  it("packs a run's answers into a few files, each part what the file of its name holds today", async () => {
    fresh();
    const planned: number[] = [];
    // By process: the files it planned (none when it never asked for room) and the files it wrote.
    let plans: (number | undefined)[] = [];
    let puts: number[] = [];
    const written = async (of: number) => {
      plans = [];
      puts = Array.from({ length: of }, () => 0);
      const files = new Map<string, { bytes: Buffer; meta?: PutMeta }>();
      const sinkOf = (at: number): FileSink => ({
        begin: async (_, count) => {
          planned.push(count);
          plans[at] = count;
        },
        put: async (bucket, key, bytes, meta) => {
          puts[at]!++;
          if (bucket === "public") files.set(key, { bytes: Buffer.from(bytes), meta });
        },
      });
      const counts = Array.from({ length: of }, () => Promise.withResolvers<NameCounts>());
      const handed = Array.from({ length: of }, () => Promise.withResolvers<Blocks>());
      const all = <T>(given: PromiseWithResolvers<T>[]) =>
        Promise.all(given.map(({ promise }) => promise));
      const helpers: Promise<unknown>[] = [];
      const run = (at: number) =>
        exportReadyAnswers(sinkOf(at), {
          now: NOW,
          held: 5,
          part: {
            at,
            of,
            exchange(mine) {
              counts[at]!.resolve(mine);
              return all(counts);
            },
            async blocks(mine) {
              handed[at]!.resolve(mine);
              return at ? [] : all(handed);
            },
            others: async () => void (await Promise.all(helpers)),
          },
        });
      for (let at = 1; at < of; at++) helpers.push(run(at));
      await run(0);
      return files;
    };
    const pointer = (files: Awaited<ReturnType<typeof written>>) =>
      JSON.parse(files.get(NEWEST_ANSWERS)!.bytes.toString()) as NewestAnswers;
    const plain = await written(1);
    // Both switches at once: a helper hands its answers and its companies' jobs over together.
    Object.assign(process.env, { READY_PACKED: "1", COMPANY_JOBS_PACKED: "1" });
    const packed = await written(2).finally(() => {
      delete process.env.READY_PACKED;
      delete process.env.COMPANY_JOBS_PACKED;
    });

    expect(pointer(plain)).not.toHaveProperty("packed");
    // The helper writes nothing, so it asks for no room: the asking alone lists the bucket's notes.
    expect(planned).toEqual([plain.size + 4, 10]);
    const { packed: listName, ...same } = pointer(packed);
    expect(same).toEqual(pointer(plain));
    const own = ofRun(same.version, "");
    const names = [...plain.keys()].flatMap((key) =>
      key === NEWEST_ANSWERS ? [] : key.slice(own.length),
    );
    expect(names.length).toBeGreaterThan(10);
    const list = JSON.parse(
      brotliDecompressSync(packed.get(own + listName)!.bytes).toString(),
    ) as PackedParts;
    expect(Object.keys(list).sort()).toEqual(names.sort());
    for (const name of names) {
      const [file, from, to] = list[name]!;
      const today = plain.get(own + name)!;
      const big = packed.get(own + file)!;
      // No content-encoding: with one, a part of the file can't be asked for.
      expect(big.meta).toEqual({ type: "application/octet-stream", cache: today.meta!.cache });
      expect(gunzipSync(big.bytes.subarray(from, to)).toString()).toBe(
        brotliDecompressSync(today.bytes).toString(),
      );
    }
    expect(packed.get(own + listName)!.meta!.cache).toContain("immutable");
    // Nothing under a name an older script asks for: it gets one "not found", then asks the API.
    expect([...packed.keys()].filter((key) => plain.has(key))).toEqual([NEWEST_ANSWERS]);
    expect([...packed.keys()].at(-1)).toBe(NEWEST_ANSWERS);
    const files = new Set(Object.values(list).map(([file]) => file));
    expect(files.size).toBeLessThanOrEqual(5);
    expect(packed.size).toBe(files.size + 2);
    expect(list["suggest.json"]![0]).toBe(list[readyFile("places", "")]![0]);

    // In each state of the two switches, empty as GitHub passes an unset one, a process plans what it writes.
    for (const [answers, jobs] of ["", "1"].flatMap((on) => [
      [on, ""] as const,
      [on, "1"] as const,
    ])) {
      Object.assign(process.env, { READY_PACKED: answers, COMPANY_JOBS_PACKED: jobs });
      await written(2).finally(() => {
        delete process.env.READY_PACKED;
        delete process.env.COMPANY_JOBS_PACKED;
      });
      // Never under, which costs a second usage note; at most 4 over, or the month's count runs high.
      const fits = puts.every(
        (count, at) => count <= (plans[at] ?? 0) && (plans[at] ?? 0) <= count + 4,
      );
      expect([answers, jobs, plans, puts, fits]).toEqual([answers, jobs, plans, puts, true]);
    }
  });
});

describe("the ready answers' two switches", () => {
  it("reach every workflow step that makes the answers", () => {
    for (const workflow of ["daily", "company-pages"]) {
      const steps = readFileSync(`.github/workflows/${workflow}.yml`, "utf8").split("\n      - ");
      const making = steps.filter((step) => step.includes("scripts/jobs/ready-answers.ts"));
      expect([workflow, making.length]).toEqual([workflow, 1]);
      for (const name of ["COMPANY_JOBS_PACKED", "READY_PACKED"])
        expect(making[0]).toContain(`${name}: \${{ vars.${name} }}`);
    }
  });
});
