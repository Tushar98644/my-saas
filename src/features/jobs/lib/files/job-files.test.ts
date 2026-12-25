import { mkdtemp, rm } from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { companyVisa, jobCountsRow } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { R2Client } from "@/lib/r2/client";
import { signRequest } from "@/lib/r2/sigv4";
import { levelCode, listingIdOf } from "@/features/jobs/lib/store/codes";
import { companyIndex } from "@/features/jobs/lib/companies/companies";
import { historyFor } from "@/features/jobs/lib/store/history";
import {
  poolCompanies,
  poolOpenings,
  readStoredCounts,
  rebuildMatchIndex,
} from "@/features/jobs/lib/match/match-index";
import { FACTS_SHIFT, jobIdsByUrl, searchDocs } from "@/features/jobs/lib/store/packs";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { copyRows, jobCounts, listingRows } from "@/features/jobs/lib/read/records";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { changeJobs, storedJobs } from "@/features/jobs/lib/test-fixtures";
import { acceptedPlaces } from "@/features/jobs/lib/match/looking-for";
import { roleGate } from "@/features/jobs/lib/match/role-gate";
import { DEFAULT_FILTERS } from "@/features/jobs/lib/types";
import { companyJobsFile } from "@/features/board/lib/member-pages";
import {
  cityJobs,
  companyFile,
  companyShard,
  READY_SIZES,
  readyFile,
} from "@/features/board/lib/ready";
import type { NameCounts } from "@/features/board/lib/suggest";
import { exportJobFiles } from "./export";
import { exportReadyAnswers } from "./ready-answers";
import { decodeScan, encodeScan, packEntries, unpackEntries, type MetaFile } from "./format";
import { scanOf } from "./scan-of";
import { localSink, r2Sink, heldBytes, BucketFullError, PUBLIC_HELD, type FileSink } from "./sink";
import { jobFiles, matchingFiles, regionFiles, resetJobFiles, sourceFromEnv } from "./read";
import { CARD_SHARDS, OLD_SHARDS_IN_FILE, SHARDS_IN_FILE, versionOf, wordFile } from "./layout";

describe("SigV4", () => {
  it("signs AWS's own GET Object example", () => {
    const headers = signRequest(
      {
        method: "GET",
        url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"),
        headers: { range: "bytes=0-9" },
        payloadHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        region: "us-east-1",
        at: new Date("2013-05-24T00:00:00Z"),
      },
      {
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      },
    );
    expect(headers.authorization).toBe(
      "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, " +
        "SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, " +
        "Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
    );
  });
});

describe("formats", () => {
  it("keeps named entries and word files apart", () => {
    const entries = [
      ["go", Uint8Array.of(1, 2)],
      ["é", Uint8Array.of()],
    ] as const;
    expect([...unpackEntries(packEntries(entries))]).toEqual(
      entries.map(([name, bytes]) => [name, Buffer.from(bytes)]),
    );
    expect(wordFile("golang")).toBe(wordFile("go"));
    expect(wordFile("g")).toBe("67");
    expect(versionOf(Date.UTC(2026, 11, 18, 5), "run 42/x")).toBe("2026-12-18/run42x");
  });
});

function fakeS3(secret: string) {
  const objects = new Map<string, Buffer>();
  const puts: string[] = [];
  const lists: string[] = [];
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const url = new URL(req.url!, `http://${req.headers.host}`);
      const given = String(req.headers.authorization ?? "");
      const signed = /SignedHeaders=([^,]+)/.exec(given)?.[1]?.split(";") ?? [];
      const headers: Record<string, string> = {};
      for (const name of signed)
        if (!["host", "x-amz-date", "x-amz-content-sha256"].includes(name))
          headers[name] = String(req.headers[name]);
      const stamp = String(req.headers["x-amz-date"]);
      const at = new Date(
        `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(9, 11)}:${stamp.slice(11, 13)}:${stamp.slice(13, 15)}Z`,
      );
      const expected = signRequest(
        {
          method: req.method!,
          url,
          headers,
          payloadHash: String(req.headers["x-amz-content-sha256"]),
          region: "auto",
          at,
        },
        { accessKeyId: "key", secretAccessKey: secret },
      ).authorization;
      if (expected !== given) {
        res.writeHead(403).end("bad signature");
        return;
      }
      const [, bucket, ...rest] = url.pathname.split("/");
      const key = decodeURIComponent(rest.join("/"));
      if (req.method === "PUT") {
        objects.set(`${bucket}/${key}`, body);
        puts.push(`${bucket}/${key}`);
        res.writeHead(200).end();
      } else if (req.method === "DELETE") {
        objects.delete(`${bucket}/${key}`);
        res.writeHead(204).end();
      } else if (url.searchParams.get("list-type") === "2") {
        lists.push(bucket!);
        const items = [...objects]
          .filter(([name]) => name.startsWith(`${bucket}/`))
          .map(
            ([name, bytes]) =>
              `<Contents><Key>${name.slice(bucket!.length + 1)}</Key><Size>${bytes.length}</Size></Contents>`,
          );
        res
          .writeHead(200)
          .end(
            `<ListBucketResult><IsTruncated>false</IsTruncated>${items.join("")}</ListBucketResult>`,
          );
      } else {
        const found = objects.get(`${bucket}/${key}`);
        if (found) res.writeHead(200).end(found);
        else res.writeHead(404).end();
      }
    });
  });
  return { server, objects, puts, lists };
}

describe("R2 client and upload guard", () => {
  const s3 = fakeS3("secret");
  let endpoint = "";
  beforeAll(async () => {
    await new Promise<void>((resolve) => s3.server.listen(0, "127.0.0.1", resolve));
    endpoint = `http://127.0.0.1:${(s3.server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => s3.server.close(() => resolve())));

  it("puts, lists, gets and deletes signed objects, and a wrong key is refused", async () => {
    const client = new R2Client({ endpoint, accessKeyId: "key", secretAccessKey: "secret" });
    await client.put("otto-jobs", "v/2026-12-18/a/meta.br", Buffer.from("hello"));
    expect((await client.get("otto-jobs", "v/2026-12-18/a/meta.br"))?.toString()).toBe("hello");
    expect(await client.get("otto-jobs", "missing")).toBeNull();
    expect(await client.list("otto-jobs", "v/")).toEqual([
      { key: "v/2026-12-18/a/meta.br", size: 5 },
    ]);
    await client.put("otto-jobs-private", "state/gone", Buffer.from("x"));
    await client.delete("otto-jobs-private", "state/gone");
    await client.delete("otto-jobs-private", "state/gone");
    expect(await client.get("otto-jobs-private", "state/gone")).toBeNull();
    const wrong = new R2Client({ endpoint, accessKeyId: "key", secretAccessKey: "nope" });
    await expect(wrong.get("otto-jobs", "v/2026-12-18/a/meta.br")).rejects.toThrow(/403/);
  });

  it("uploads nothing when the buckets would pass the limit", async () => {
    const client = new R2Client({ endpoint, accessKeyId: "key", secretAccessKey: "secret" });
    const sink = r2Sink(client, 4, 100);
    await heldBytes(client);
    const before = s3.puts.length;
    await expect(sink.begin(96, 1)).rejects.toBeInstanceOf(BucketFullError);
    await expect(sink.put("public", "x", Buffer.from("x"))).rejects.toThrow(/begin/);
    expect(s3.puts.length).toBe(before);
    const roomy = r2Sink(client, 4, 1_000);
    await roomy.begin(10, 1);
    await roomy.put("private", "v/x/links/1.br", Buffer.from("x"));
    expect(s3.objects.has("otto-jobs-private/v/x/links/1.br")).toBe(true);
  });

  it("lists the public bucket for its size once in 7 days, or when the kept size can't be read", async () => {
    const client = new R2Client({ endpoint, accessKeyId: "key", secretAccessKey: "secret" });
    const note = `otto-jobs-private/${PUBLIC_HELD}`;
    const sizeOf = (bucket: string) =>
      [...s3.objects].reduce((sum, [name, bytes]) => {
        return name.startsWith(`${bucket}/`) ? sum + bytes.length : sum;
      }, 0);
    const kept = () => JSON.parse(String(s3.objects.get(note))) as { bytes: number; at: number };
    const held = async () => {
      s3.lists.length = 0;
      const bytes = await heldBytes(client);
      return { bytes, lists: [...s3.lists].sort() };
    };
    s3.objects.delete(note);
    expect((await held()).lists).toEqual(["otto-jobs", "otto-jobs-private"]);
    const first = sizeOf("otto-jobs");
    expect(kept().bytes).toBe(first);

    await client.put("otto-jobs", "company/new.html", Buffer.from("a page"));
    expect(await held()).toEqual({
      bytes: first + sizeOf("otto-jobs-private"),
      lists: ["otto-jobs-private"],
    });

    const old = { bytes: first, at: Date.now() - 8 * DAY };
    for (const stale of [JSON.stringify(old), "not json", JSON.stringify({ at: Date.now() })]) {
      s3.objects.set(note, Buffer.from(stale));
      expect((await held()).lists).toEqual(["otto-jobs", "otto-jobs-private"]);
      expect(kept().bytes).toBe(first + 6);
      expect(Date.now() - kept().at).toBeLessThan(DAY);
    }
    s3.objects.delete("otto-jobs/company/new.html");
  });

  it("books a writer's whole plan in one usage note, also on the day it lists the public bucket again", async () => {
    const client = new R2Client(
      { endpoint, accessKeyId: "key", secretAccessKey: "secret" },
      { usageBucket: "otto-jobs-private" },
    );
    s3.objects.delete(`otto-jobs-private/${PUBLIC_HELD}`);
    const sink = r2Sink(client, 4, 1_000_000);
    const before = s3.puts.length;
    await sink.begin(10, 60);
    await Promise.all(
      Array.from({ length: 60 }, (_, n) =>
        sink.put("private", `v/x/planned/${n}`, Buffer.from("x")),
      ),
    );
    const notes = s3.puts.slice(before).filter((key) => key.includes("/usage/"));
    // 60 planned files and the kept size's own file.
    expect(notes.map((key) => key.replace(/^.*_/, ""))).toEqual(["61"]);
    expect(s3.objects.has(`otto-jobs-private/${PUBLIC_HELD}`)).toBe(true);
  });
});

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 9, 6);

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: `Backend Engineer ${id}`,
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: `Build services in Go and PostgreSQL on Kubernetes. Job ${id}.`,
    ...overrides,
  };
}

describe("job files match the database", () => {
  let dir = "";
  afterEach(async () => {
    delete process.env.JOBS_FROM_FILES;
    delete process.env.JOB_FILES_DIR;
    resetJobFiles();
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("answers matches, the map, rows, copies, counts, search, links, companies and history as job_packs does", async () => {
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
        raw("1"),
        raw("2", { title: "Senior Backend Engineer", location: "Berlin, Germany", remote: false }),
        raw("3", { title: "Account Executive", text: "Sell SaaS. Salesforce, HubSpot." }),
        raw("4", {
          title: "Frontend Engineer",
          text: "React, TypeScript and Go.",
          location: "Hybrid - London, UK",
          remote: false,
        }),
        raw("5", {
          title: "Data Engineer",
          text: "Python, Spark, PostgreSQL.",
          postedAt: NOW - 3 * DAY,
        }),
        raw("6", { title: "Backend Engineer", location: "Munich, Germany", remote: false }),
      ],
      NOW,
      { snapshot: true },
    );
    await saveJobs(
      db,
      { source: "lever", board: "beta" },
      [
        raw("b1", {
          company: "Beta",
          title: "Platform Engineer",
          url: "https://jobs.lever.co/beta/b1",
          text: "Kubernetes, Go, Terraform.",
        }),
        raw("b2", {
          company: "Beta",
          title: "Backend Engineer",
          url: "https://jobs.lever.co/beta/b2",
          location: "Paris, France",
          remote: false,
        }),
      ],
      NOW,
      { snapshot: true },
    );
    await refreshSkillWeights(db, NOW);
    await rebuildMatchIndex(db, NOW);

    const query = {
      skills: ["Go", "PostgreSQL", "Kubernetes", "React"],
      families: ["engineering" as const],
      seniority: "mid" as const,
      filters: DEFAULT_FILTERS,
      weights: new Map<string, number>(),
      places: null,
    };
    const queries = [
      query,
      { ...query, filters: { ...DEFAULT_FILTERS, remote: true } },
      { ...query, filters: { ...DEFAULT_FILTERS, workMode: "hybrid" as const } },
      { ...query, filters: { ...DEFAULT_FILTERS, q: "backend" } },
      { ...query, seniority: "senior" as const, places: ["DE"] },
      { ...query, skills: [], families: [] as never[] },
    ];
    const jobs = await storedJobs(db);
    const ids = jobs.map((job) => job.id);
    const read = async () => {
      const counts = await readStoredCounts(db);
      return {
        counts,
        pools: await Promise.all(
          queries.map(async (q) => {
            const pool = await poolOpenings(db, q, counts, NOW);
            return {
              groups: pool.groups,
              ids: pool.openings.map((o) => [o.row.id, o.copies.length]),
            };
          }),
        ),
        map: (await poolCompanies(db, query, counts, NOW)).companies.sort((a, b) =>
          `${a.board}:${a.company}:${a.city}`.localeCompare(`${b.board}:${b.company}:${b.city}`),
        ),
        rows: (await listingRows(db, ids)).sort((a, b) => a.listing - b.listing),
        copies: (
          await copyRows(
            db,
            jobs.map((job) => ({ board: Math.floor(job.id / 2 ** 38), grp: job.grp })),
          )
        ).length,
        jobCounts: await jobCounts(db, NOW),
        search: await Promise.all(
          [["backend"], ["g"], ["engineer", "berlin"], []].map((words) =>
            searchDocs(db, words, false, { limit: 10, offset: 0 }),
          ),
        ),
        remote: await searchDocs(db, [], true, { limit: 10, offset: 0 }),
        url: await jobIdsByUrl(db, "https://jobs.lever.co/beta/b1"),
        companies: [
          ...(
            await companyIndex(db, (counts?.builtAt ?? 0) + (process.env.JOBS_FROM_FILES ? 1 : 0))
          ).byKey.keys(),
        ].sort(),
        history: [
          ...(await historyFor(
            db,
            (await listingRows(db, ids)).map((row) => row.id),
            NOW + 90 * DAY,
          )),
        ],
      };
    };
    const fromDb = await read();
    expect(fromDb.rows.length).toBe(8);
    expect(fromDb.pools[0]!.ids.length).toBeGreaterThan(0);

    dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
    const stats = await exportJobFiles(db, localSink(dir), { now: NOW, run: "test" });
    expect(stats.jobs).toBe(8);
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
    resetJobFiles();
    const fromFiles = await read();
    expect(fromFiles).toEqual(fromDb);
    expect(listingIdOf(fromFiles.rows[0]!.id)).toBe(fromFiles.rows[0]!.listing);

    const placeLists = [
      ["DE"],
      ["FR"],
      ["US"],
      acceptedPlaces("g:europe"),
      acceptedPlaces("c:GB"),
      acceptedPlaces("g:apac"),
      acceptedPlaces("c:US"),
    ];
    const byPlaces = async () => {
      const counts = await readStoredCounts(db);
      const out = [];
      for (const places of placeLists) {
        const pool = await poolOpenings(db, { ...query, places }, counts, NOW);
        out.push(pool.openings.map((o) => [o.row.id, o.copies.length]));
      }
      return out;
    };
    const gates = [
      roleGate({ occupation: "15-1252.00", family: null }),
      roleGate({ occupation: "29-1141.00", family: null }),
      roleGate({ occupation: null, family: "engineering" }),
      roleGate({ occupation: null, family: "data" }),
    ];
    const byRole = async () => {
      const counts = await readStoredCounts(db);
      const out = [];
      for (const gate of gates)
        for (const places of [null, ["DE"]])
          for (const q of ["", "engineer"]) {
            const asked = { ...query, places, gate, filters: { ...DEFAULT_FILTERS, q } };
            const pool = await poolOpenings(db, asked, counts, NOW);
            const map = await poolCompanies(db, asked, counts, NOW);
            const found = pool.openings.map((o) => [o.row.id, o.copies.length]);
            out.push({ found, groups: pool.groups, mapped: map.openings });
          }
      return out;
    };
    delete process.env.JOBS_FROM_FILES;
    const rolesFromDb = await byRole();
    expect(rolesFromDb.some(({ found }) => found.length > 0)).toBe(true);
    const placesFromDb = await byPlaces();
    expect(placesFromDb.some((ids) => ids.length > 0)).toBe(true);
    process.env.JOBS_FROM_FILES = "1";
    resetJobFiles();
    expect((await regionFiles(["US"])).scan.n).toBeLessThan(8);
    expect(await byPlaces()).toEqual(placesFromDb);
    resetJobFiles();
    const nurses = { places: null, gate: gates[1] };
    expect((await matchingFiles(nurses)).scan.n).toBe(0);
    expect(await byRole()).toEqual(rolesFromDb);
  });

  it("answers the common searches the same however many processes share them, the pointer last", async () => {
    await resetDb();
    const db = await getDb();
    const seeds = [
      { ats: "greenhouse" as const, token: "acme", company: "Acme" },
      { ats: "lever" as const, token: "beta", company: "Beta" },
    ];
    await syncBoards(db, seeds);
    for (const { ats, token, company } of seeds)
      await saveJobs(
        db,
        { source: ats, board: token },
        [1, 2, 3].map((n) => raw(`${token}${n}`, { company, location: "Berlin, Germany" })),
        NOW,
        { snapshot: true },
      );
    await rebuildMatchIndex(db, NOW);
    dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
    await exportJobFiles(db, localSink(dir), { now: NOW, run: "test" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
    resetJobFiles();

    const written = async (of: number) => {
      const files = new Map<string, string>();
      const shared: { give: (counts: NameCounts) => void; counts: Promise<NameCounts> }[] =
        Array.from({ length: of }, () => {
          let give!: (counts: NameCounts) => void;
          return { counts: new Promise<NameCounts>((done) => (give = done)), give };
        });
      const sink: FileSink = {
        begin: async () => {},
        put: async (bucket, key, bytes, meta) => {
          const plain = meta?.encoding ? brotliDecompressSync(bytes) : Buffer.from(bytes);
          expect(files.has(key)).toBe(false);
          files.set(key, bucket === "private" ? "private" : plain.toString("utf8"));
        },
      };
      const helpers: Promise<unknown>[] = [];
      const run = (at: number) =>
        exportReadyAnswers(sink, {
          now: NOW,
          part: {
            at,
            of,
            exchange: (mine) => {
              shared[at]!.give(mine);
              return Promise.all(shared.map(({ counts }) => counts));
            },
            others: async () => void (await Promise.all(helpers)),
          },
        });
      for (let at = 1; at < of; at++) helpers.push(run(at));
      await run(0);
      expect([...files.keys()].at(-1)).toBe("answers.json");
      return files;
    };
    const alone = await written(1);
    expect(JSON.parse(alone.get("answers.json")!)).toMatchObject({ sizes: READY_SIZES });
    expect(alone.size).toBeGreaterThan(10);
    const json = (file: string) => JSON.parse(alone.get(`v/${newest.version}/answers/${file}`)!);
    const newest = JSON.parse(alone.get("answers.json")!) as { version: string };
    const acme = json(companyFile(companyShard("acme")));
    expect(acme.companies.acme).toMatchObject({ name: "Acme" });
    expect(acme.answers).toEqual({});
    expect(alone.get(`v/${newest.version}/${companyJobsFile("acme")}`)).toBe("private");
    const [berlin] = json(readyFile("places", "")).answers["places?"].cities;
    const asked = cityJobs(berlin.where);
    const city = json(readyFile("board", asked));
    expect(city.cities[berlin.where.toLowerCase()][0]).toEqual(berlin);
    expect(city.answers[`board?${asked}`].total).toBe(berlin.jobs);
    const three = await written(3);
    expect(Object.fromEntries([...three].sort())).toEqual(Object.fromEntries([...alone].sort()));
  });

  it("shows an older job's level by today's rules, also when the index build that stores it failed", async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    const board = { source: "greenhouse" as const, board: "acme" };
    await saveJobs(db, board, [raw("1", { title: "Senior Nurse" })], NOW, { snapshot: true });
    await rebuildMatchIndex(db, NOW);
    const level = async () => {
      dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
      await exportJobFiles(db, localSink(dir), { now: NOW, run: "test" });
      process.env.JOBS_FROM_FILES = "1";
      process.env.JOB_FILES_DIR = dir;
      resetJobFiles();
      const { scan } = await jobFiles();
      delete process.env.JOBS_FROM_FILES;
      return (scan.facts[0]! >> FACTS_SHIFT.level) & 7;
    };
    await changeJobs(
      db,
      () => true,
      (job) => {
        job.level = levelCode("mid");
      },
    );
    await db.update(jobCountsRow).set({ rules: 0 });
    expect(await level()).toBe(levelCode("senior"));
    await rebuildMatchIndex(db, NOW);
    expect((await storedJobs(db))[0]!.level).toBe(levelCode("senior"));
    expect(await level()).toBe(levelCode("senior"));
  });

  it("leaves out a stored job too old to show", async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    const board = { source: "greenhouse" as const, board: "acme" };
    const old = raw("old", { title: "Data Analyst", postedAt: null });
    await saveJobs(db, board, [old], NOW - 4_000 * DAY, { snapshot: true });
    await saveJobs(db, board, [old, raw("new")], NOW, { snapshot: true });
    await rebuildMatchIndex(db, NOW);
    dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
    const stats = await exportJobFiles(db, localSink(dir), { now: NOW, run: "test" });
    expect(stats.jobs).toBe(1);
  });

  it("says when the visa registers were read, and the petitions of names checked by hand only", async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    const board = { source: "greenhouse" as const, board: "acme" };
    const jobs = [raw("1"), raw("2", { company: "Stripe" })];
    await saveJobs(db, board, jobs, NOW, { snapshot: true });
    await rebuildMatchIndex(db, NOW);
    const facts = { h1bYear: 2023, h1bApprovals: 7, checkedAt: NOW - DAY };
    await db
      .insert(companyVisa)
      .values(["acme", "stripe"].map((companyKey) => ({ companyKey, ...facts })));
    dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
    await exportJobFiles(db, localSink(dir), { now: NOW, run: "test" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
    resetJobFiles();
    const { meta } = await jobFiles();
    expect(meta.visa).toHaveLength(2);
    expect(meta.registers).toEqual({ readAt: NOW - DAY, approvals: [["stripe", 7]] });
  });

  it("leaves links, board ids and posts out of the public files", async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [raw("secret-77", { title: "Backend Engineer", text: "Go and Kubernetes." })],
      NOW,
      { snapshot: true },
    );
    await rebuildMatchIndex(db, NOW);
    dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
    const written: { bucket: string; key: string; bytes: Uint8Array }[] = [];
    const sink = localSink(dir);
    let planned = 0;
    await exportJobFiles(
      db,
      {
        begin: async (_bytes, files) => void (planned = files),
        put: async (bucket, key, bytes, meta) => {
          written.push({ bucket, key, bytes });
          await sink.put(bucket, key, bytes, meta);
        },
      },
      { now: NOW, run: "test" },
    );
    // Past its plan a writer books a second usage note, which is one more write.
    expect(planned).toBe(written.length);
    const { readJsonFile, unbrotli } = await import("./format");
    const fileAt = (end: string) => written.find(({ key }) => key.endsWith(end))!;
    const { bundles } = readJsonFile<MetaFile>(fileAt("/meta.br").bytes);
    const parts: typeof written = [];
    for (let file = 0, shard = 0; file < CARD_SHARDS / SHARDS_IN_FILE; file++) {
      const { bytes } = fileAt(`/cards/b${file}.bin`);
      for (let at = 0, k = 0; k < SHARDS_IN_FILE; k++, shard++) {
        const length = bundles!.cards[shard]!;
        parts.push({ bucket: "private", key: "card", bytes: bytes.subarray(at, at + length) });
        at += length;
      }
    }
    for (const kind of ["links", "posts", "company-pages"] as const) {
      const files = written.filter(({ key }) => key.includes(`/${kind}/`));
      expect(files).toHaveLength(Math.ceil(256 / SHARDS_IN_FILE));
      expect(bundles![kind]).toHaveLength(256);
    }
    for (const [file, from, length] of Object.values(bundles!.words)) {
      const { bytes } = fileAt(`/words/b${file}.bin`);
      parts.push({ bucket: "private", key: "word", bytes: bytes.subarray(from, from + length) });
    }
    expect(parts.some(({ bytes }) => unbrotli(bytes).includes("Backend Engineer"))).toBe(true);
    // R2's free plan counts every file written.
    expect(written.length).toBeLessThan(40);
    // The whole job list would be one download for a scraper: only the pointer is public.
    const open = written.filter(({ bucket }) => bucket === "public");
    expect(open.map(({ key }) => key)).toEqual(["latest.json"]);
    expect(JSON.parse(Buffer.from(open[0]!.bytes).toString())).toMatchObject({ closed: true });

    process.env.JOBS_FROM_FILES = "1";
    resetJobFiles({
      pub: async (key, part) => {
        const file = written.find((item) => item.key === key);
        if (!file || /\/(links|posts)\//.test(key)) return null;
        const bytes = Buffer.from(
          key === "latest.json"
            ? JSON.stringify({
                ...JSON.parse(Buffer.from(file.bytes).toString()),
                closed: undefined,
              })
            : file.bytes,
        );
        return part ? bytes.subarray(part.from, part.from + part.length) : bytes;
      },
      priv: null,
    });
    const rows = await listingRows(
      db,
      (await storedJobs(db)).map((job) => job.id),
    );
    expect(rows.map((row) => [row.title, row.url, row.ext])).toEqual([
      ["Backend Engineer", "", ""],
    ]);
  });

  it("asks for the whole scan beside the meta, once, and again after a failed read", async () => {
    const { jobFiles } = await import("./read");
    const asked: string[] = [];
    let answerMeta = (): void => {};
    resetJobFiles({
      pub: async (key) => {
        if (key === "latest.json")
          return Buffer.from(JSON.stringify({ version: "v1", at: "", builtAt: "", jobs: 0 }));
        asked.push(key.split("/").at(-1)!);
        if (key.endsWith("/meta.br")) await new Promise<void>((done) => (answerMeta = done));
        return null;
      },
      priv: null,
    });
    const reads = Promise.allSettled([jobFiles(), jobFiles()]);
    await vi.waitFor(() => expect(asked).toEqual(["meta.br", "scan.br"]));
    answerMeta();
    expect((await reads).map(({ status }) => status)).toEqual(["rejected", "rejected"]);
    const again = Promise.allSettled([jobFiles()]);
    await vi.waitFor(() => expect(asked.slice(2)).toEqual(["meta.br", "scan.br"]));
    answerMeta();
    await again;
    resetJobFiles();
  });

  it("reads part of a file over HTTP, also when the server sends the whole file", async () => {
    const whole = Buffer.from("0123456789");
    const asked: (string | undefined)[] = [];
    const server = http.createServer((req, res) => {
      asked.push(req.headers.range);
      if (req.url === "/ranged") res.writeHead(206).end(whole.subarray(2, 6));
      else if (req.url === "/whole") res.writeHead(200).end(whole);
      else if (req.url === "/short") res.writeHead(206).end(whole.subarray(0, 1));
      else res.writeHead(404).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    process.env.JOBS_DATA_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const { pub } = sourceFromEnv();
      const part = { from: 2, length: 4 };
      expect((await pub("ranged", part))?.toString()).toBe("2345");
      expect((await pub("whole", part))?.toString()).toBe("2345");
      expect((await pub("whole"))?.toString()).toBe("0123456789");
      expect(await pub("none", part)).toBeNull();
      await expect(pub("short", part)).rejects.toThrow("206");
      expect(asked.slice(0, 3)).toEqual(["bytes=2-5", "bytes=2-5", undefined]);
    } finally {
      delete process.env.JOBS_DATA_URL;
      server.close();
    }
  });

  it("round-trips the scan", async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(db, { source: "greenhouse", board: "acme" }, [raw("1"), raw("2")], NOW, {
      snapshot: true,
    });
    const scan = scanOf(await storedJobs(db));
    const back = decodeScan(encodeScan(scan));
    expect(back.n).toBe(2);
    expect([...back.id]).toEqual([...scan.id]);
    expect([...back.skills]).toEqual([...scan.skills]);
    expect(back.dicts).toEqual(scan.dicts);
  });

  it("reads a private shard from its bundle, and from its own file in an older run", async () => {
    const { privateShard } = await import("./read");
    const files: Record<string, string> = {
      "v/new/links/b0.bin": "aabbb",
      "v/new/links/b1.bin": "cccc",
      "v/old/links/1.br": "old",
    };
    resetJobFiles({
      pub: async () => null,
      priv: async (key, part) => {
        const bytes = files[key] ? Buffer.from(files[key]) : null;
        return bytes && part && key.endsWith("b0.bin")
          ? bytes.subarray(part.from, part.from + part.length)
          : bytes;
      },
    });
    const run = (version: string, bundles: object) =>
      ({ version, meta: { bundles } }) as unknown as Parameters<typeof privateShard>[0];
    for (const [per, said] of [
      [SHARDS_IN_FILE, { per: SHARDS_IN_FILE }],
      [128, { per: 128 }],
      [OLD_SHARDS_IN_FILE, {}],
    ] as const) {
      const links = Array.from({ length: per + 1 }, () => 0);
      links.splice(0, 2, 2, 3);
      links[per] = 4;
      const packed = run("new", { ...said, links });
      expect(String(await privateShard(packed, "links", 1))).toBe("bbb");
      expect(await privateShard(packed, "links", 2)).toBeNull();
      expect(String(await privateShard(packed, "links", per))).toBe("cccc");
    }
    expect(String(await privateShard(run("old", {}), "links", 1))).toBe("old");
    resetJobFiles();
  });
});
