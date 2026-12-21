import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import {
  applyCollected,
  collectFiles,
  collectorOf,
  collects,
  endRecord,
  fileSink,
  workableHalf,
  type CollectRecord,
} from "./collect";
import { cardShard, linkShard, postShard } from "@/features/jobs/lib/files/layout";
import { boardOfId, boardRange, listingId, listingIdOf, MAX_BOARD_ID, publicJobId } from "./codes";
import { boardUrl, pacer, runJobsIngest, workdayShard } from "./ingest";
import { jobsByIds } from "./packs";
import { contentHash } from "./normalize";
import type { RawJob } from "./parsers";
import { mpsvDetailUrl, parseMpsv, withoutContacts } from "./parsers/mpsv";
import { workdayBoard } from "./careers";
import { listingRows } from "./records";
import {
  jobtechUrl,
  readJobtech,
  readMpsv,
  REGISTER_LIMITS,
  type RegisterFetch,
} from "./registers";
import { listedOnlyHash, removeJobs, saveJobs, STORE_LIMITS, syncBoards } from "./store";
import {
  GREENHOUSE_BOARD,
  REMOTE_OK_FEED,
  storedJobs,
  WORKABLE_ACCOUNT,
  WORKDAY_ROBOTS,
} from "./test-fixtures";
import {
  fullReadDay,
  isShardStop,
  readWorkday,
  WORKDAY_LIMITS,
  type WorkdayFetch,
} from "./workday";

vi.mock("node:dns", async (importOriginal) =>
  (await import("@/features/jobs/lib/posting/test-network")).dnsMock(await importOriginal()),
);
vi.mock(
  "@/features/jobs/lib/posting/transport",
  async () => (await import("@/features/jobs/lib/posting/test-network")).transportMock,
);

const NOW = Date.UTC(2026, 11, 18, 6);
const DAY = 86_400_000;

// ---------------------------------------------------------------- readers

const VACANCY = {
  portalId: 67272804,
  pozadovanaProfese: { cs: "Pomocní montážní dělníci" },
  zamestnavatel: { ico: "05283582", nazev: "ROS HOUSE s.r.o." },
  datumVlozeni: "2026-06-17T00:00:00.000Z",
  expirace: null,
  upresnujiciInformace: {
    cs: "Pondělí - Pátek 8 - 16h. Volejte 735 350 555 nebo pište na roshouse@email.cz.",
  },
  urlAdresa: null,
  mesicniMzdaOd: 22600,
  mesicniMzdaDo: null,
  pocetHodinTydne: 40,
  pracovnePravniVztahy: [{ id: "PracovnepravniVztah/plny" }],
  mistoVykonuPrace: {
    typMistaVykonuPrace: { id: "TypMistaVykonuPrace/obec" },
    pracoviste: [
      {
        email: "hr@roshouse.cz",
        telefon: "735350555",
        nazev: "ROS HOUSE s.r.o. - Praha",
        adresa: { kraj: { id: "Kraj/19" }, obec: { id: "Obec/554782" } },
      },
    ],
  },
  prvniKontaktSeZamestnavatelem: {
    komuSeHlasit: {
      email: "roshouse@email.cz",
      telefon: "735350555",
      prijmeni: "Oleksandr Rihsko",
    },
  },
};

describe("MPSV register", () => {
  it("reads title, employer, region, dates and pay, and never a contact", () => {
    const [job, ...rest] = parseMpsv({ polozky: [VACANCY, { portalId: 2 }] });
    expect(rest).toEqual([]);
    expect(job).toMatchObject({
      externalId: "67272804",
      company: "ROS HOUSE s.r.o.",
      title: "Pomocní montážní dělníci",
      location: "Prague · Czechia",
      employmentType: "full_time",
      postedAt: Date.UTC(2026, 5, 17),
      url: mpsvDetailUrl(67272804),
    });
    expect(job!.text).toContain("Monthly pay: 22 600 CZK");
    const all = JSON.stringify(job);
    for (const contact of ["roshouse@email.cz", "hr@roshouse.cz", "735", "Rihsko"])
      expect(all).not.toContain(contact);
  });

  it("cuts e-mail addresses and phone numbers out of free text", () => {
    expect(withoutContacts("Call +420 735 350 555 or a@b.cz, from 8 to 16.")).toBe(
      "Call or , from 8 to 16.",
    );
  });

  it("reads the gzipped dump after robots.txt, and stops when robots.txt says no", async () => {
    const dump = gzipSync(JSON.stringify({ polozky: [VACANCY] }));
    const get = (robots: string): RegisterFetch => ({
      json: () => Promise.reject(new Error("unused")),
      text: () => Promise.resolve(robots),
      bytes: () => Promise.resolve(dump),
    });
    expect(await readMpsv(get("User-Agent: *\nDisallow:"))).toHaveLength(1);
    await expect(readMpsv(get("User-Agent: *\nDisallow: /"))).rejects.toMatchObject({
      reason: "blocked",
    });
  });
});

describe("JobTech register", () => {
  it("splits a window holding more than the API's offset limit and reads every ad once", async () => {
    const all = Array.from({ length: 2_500 }, (_, i) => ({
      id: String(i),
      headline: `Ad ${i}`,
      webpage_url: `https://arbetsformedlingen.se/platsbanken/annonser/${i}`,
      publication_date: new Date(NOW - 300 * DAY + i * 100_000).toISOString().slice(0, 19),
      employer: { name: "Acme AB" },
      workplace_address: { municipality: "Stockholm", region: "Stockholms län" },
    }));
    const asked: string[] = [];
    const get: RegisterFetch = {
      json: (url) => {
        asked.push(url.search);
        const after = Date.parse(`${url.searchParams.get("published-after")}Z`);
        const before = Date.parse(`${url.searchParams.get("published-before")}Z`);
        const offset = Number(url.searchParams.get("offset"));
        const inside = all.filter((ad) => {
          const at = Date.parse(`${ad.publication_date}Z`);
          return at >= after && at < before;
        });
        return Promise.resolve({
          total: { value: inside.length },
          hits: inside.slice(offset, offset + REGISTER_LIMITS.jobtechPage),
        });
      },
      text: () => Promise.reject(new Error("unused")),
      bytes: () => Promise.reject(new Error("unused")),
    };
    const raws = await readJobtech(get, NOW, Date.now() + 60_000);
    expect(new Set(raws.map((raw) => raw.externalId)).size).toBe(2_500);
    expect(raws[0]).toMatchObject({
      company: "Acme AB",
      location: "Stockholm · Stockholms län · Sverige",
    });
    expect(
      asked.every((search) => Number(new URLSearchParams(search).get("offset")) <= 2_000),
    ).toBe(true);
    expect(jobtechUrl(0, DAY, 100).toString()).toBe(
      "https://jobsearch.api.jobtechdev.se/search?published-after=1970-01-01T00%3A00%3A00&published-before=1970-01-02T00%3A00%3A00&limit=100&offset=100&sort=pubdate-asc",
    );
  });
});

// ---------------------------------------------------------------- Workday

const BOARD = workdayBoard("acme.wd1/Ext");

function listing(i: number) {
  return {
    title: `Job ${i}`,
    externalPath: `/job/Austin-TX/Job-${i}_R${i}`,
    locationsText: "Austin, TX",
    postedOn: "Posted Today",
    bulletFields: [`R${i}`],
  };
}

// A site listing `count` jobs, newest first, 20 a page, no country facet.
function site(count: number, posts: (path: string) => unknown = () => ({})) {
  const lists: number[] = [];
  let postReads = 0;
  const get = {
    json: (url: URL, body?: unknown) => {
      if (url.pathname.endsWith("/jobs")) {
        const offset = (body as { offset: number }).offset;
        lists.push(offset);
        return Promise.resolve({
          total: count,
          jobPostings: Array.from({ length: Math.max(0, Math.min(20, count - offset)) }, (_, i) =>
            listing(offset + i),
          ),
          facets: [],
        });
      }
      postReads += 1;
      return Promise.resolve(posts(url.pathname));
    },
    text: () => Promise.resolve(WORKDAY_ROBOTS),
  };
  return { get, lists, posts: () => postReads };
}

const externalId = (i: number) => `acme/Ext${listing(i).externalPath}`;

describe("Workday in the CI job database", () => {
  const limits = { ...STORE_LIMITS };
  const { perBoard } = WORKDAY_LIMITS;
  beforeEach(() => {
    Object.assign(STORE_LIMITS, { listOnlyRows: true, worldwide: true });
    Object.assign(WORKDAY_LIMITS, { perBoard: 20_000 });
  });
  afterEach(() => {
    Object.assign(STORE_LIMITS, limits);
    Object.assign(WORKDAY_LIMITS, { perBoard });
  });

  it("reads a site it holds nothing of in full, then daily only up to the first page it holds whole", async () => {
    const first = site(95);
    const none = () => Promise.resolve(new Map<string, number>());
    const full = await readWorkday(BOARD, "Acme", first.get, none, {
      readAt: NOW,
      deadline: Date.now() + 60_000,
      full: false,
      posts: { left: 0 },
    });
    expect(full.incremental).toBe(false);
    expect(first.lists).toEqual([0, 0, 20, 40, 60, 80]);
    // No post budget left: every job still goes in from its list entry.
    expect(full.raws).toHaveLength(95);
    expect(full.raws.every((raw) => raw.listingOnly)).toBe(true);
    expect(full.partial).toBe(false);

    // Next day: 3 new jobs on top; the store holds the rest.
    const day = site(98);
    const held = new Map(
      Array.from({ length: 95 }, (_, i) => [externalId(i + 3), 1] as [string, number]),
    );
    const known = (ids: string[]) =>
      Promise.resolve(new Map(ids.filter((id) => held.has(id)).map((id) => [id, 1])));
    const read = await readWorkday(BOARD, "Acme", day.get, known, {
      readAt: NOW + DAY,
      deadline: Date.now() + 60_000,
      full: false,
      posts: { left: 10 },
    });
    expect(read.incremental).toBe(true);
    // Page 1 has the 3 new jobs, page 2 none: stop there.
    expect(day.lists).toEqual([0, 20]);
    expect(day.posts()).toBeGreaterThanOrEqual(3);
  });

  it("asks a search over Workday's limit in parts, and leaves what time didn't allow open", async () => {
    // 4,500 jobs in three areas; the search itself says 2,000 and never lists past that.
    const areas = { eng: 1_900, ops: 2_100, law: 500 } as Record<string, number>;
    const sites = { north: 1_100, south: 1_000 } as Record<string, number>;
    const facet = (parameter: string, counts: Record<string, number>) => ({
      facetParameter: parameter,
      values: Object.entries(counts).map(([id, count]) => ({ id, descriptor: id, count })),
    });
    const asked: string[] = [];
    const get: WorkdayFetch = {
      json: (_url, body) => {
        const { appliedFacets, offset } = body as {
          appliedFacets: Record<string, string[]>;
          offset: number;
        };
        const { area, place } = appliedFacets;
        if (offset === 0) asked.push([...(area ?? ["all"]), ...(place ?? [])].join("+"));
        const size = place
          ? place.reduce((n, id) => n + sites[id]!, 0)
          : (area ?? Object.keys(areas)).reduce((n, id) => n + areas[id]!, 0);
        const total = Math.min(size, 2_000);
        const name = [...(area ?? []), ...(place ?? [])].join("-");
        return Promise.resolve({
          total: offset === 0 ? total : 0,
          jobPostings: Array.from(
            { length: Math.max(0, Math.min(20, total - offset)) },
            (_, i) => ({
              ...listing(offset + i),
              title: `Job ${name} ${offset + i}`,
              externalPath: `/job/Here/${name}-${offset + i}_R1`,
            }),
          ),
          facets: [facet("area", areas), facet("place", sites)],
        });
      },
      text: () => Promise.resolve(WORKDAY_ROBOTS),
    };
    const none = () => Promise.resolve(new Map<string, number>());
    const options = { readAt: NOW, full: true, posts: { left: 0 } };
    const whole = await readWorkday(BOARD, "Acme", get, none, {
      ...options,
      deadline: Date.now() + 600_000,
    });
    expect(asked).toEqual(["all", "eng", "ops", "ops+north", "ops+south", "law"]);
    expect(whole.raws).toHaveLength(4_500);
    expect(whole).toMatchObject({ partial: false, incremental: false });

    const cut = await readWorkday(BOARD, "Acme", get, none, { ...options, deadline: Date.now() });
    expect(cut.raws.length).toBeLessThan(4_500);
    expect(cut).toMatchObject({ partial: true, incremental: true });
  });

  it("spends one shard's post budget across its sites", async () => {
    const posts = { left: 4 };
    const none = () => Promise.resolve(new Map<string, number>());
    const one = site(10);
    const two = site(10);
    const deadline = Date.now() + 60_000;
    await readWorkday(BOARD, "Acme", one.get, none, { readAt: NOW, deadline, posts });
    await readWorkday(BOARD, "Acme", two.get, none, { readAt: NOW, deadline, posts });
    expect(one.posts() + two.posts()).toBe(4);
    expect(posts.left).toBe(0);
  });

  it("stops a shard on a challenge or a 429, not on one site's 403", () => {
    expect(isShardStop(new JobReadError("blocked", { detail: "challenge" }))).toBe(true);
    expect(isShardStop(new JobReadError("blocked", { detail: "http_429" }))).toBe(true);
    expect(isShardStop(new JobReadError("blocked"))).toBe(false);
  });

  it("gives every site one full read a week", () => {
    for (const token of ["a.wd1/x", "b.wd5/y", "cvshealth.wd1/CVS_Health_Careers"]) {
      const days = Array.from({ length: 7 }, (_, i) => fullReadDay(token, NOW + i * DAY));
      expect(days.filter(Boolean)).toHaveLength(1);
    }
  });

  it("paces Workday by shard: one request at a time for every tenant of wd1", async () => {
    const pace = pacer({ "*.myworkdayjobs.com": 1_500 }, 0, true);
    expect(workdayShard("acme.wd1.myworkdayjobs.com")).toBe("wd1");
    await pace(new URL("https://acme.wd1.myworkdayjobs.com/x"));
    expect(pace.readyAt("other.wd1.myworkdayjobs.com")).toBeGreaterThan(Date.now() + 1_000);
    expect(pace.readyAt("other.wd5.myworkdayjobs.com")).toBe(0);
    const perTenant = pacer({ "*.myworkdayjobs.com": 1_500 }, 0, false);
    await perTenant(new URL("https://acme.wd1.myworkdayjobs.com/x"));
    expect(perTenant.readyAt("other.wd1.myworkdayjobs.com")).toBe(0);
  });
});

describe("Workday shard stop in a run", () => {
  const limits = { ...STORE_LIMITS };
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await resetDb();
    fakeNet.reset();
  });
  afterEach(() => {
    vi.useRealTimers();
    Object.assign(STORE_LIMITS, limits);
  });

  it("leaves every site of a challenged shard due, and no site failed", async () => {
    const seeds = ["one", "two", "three"].map((tenant) => ({
      ats: "workday" as const,
      token: `${tenant}.wd1/Ext`,
      company: tenant,
    }));
    for (const { token } of seeds) {
      const host = `${token.split(".")[0]}.wd1.myworkdayjobs.com`;
      fakeNet.resolve(host, "93.184.216.34");
      fakeNet.route(`https://${host}/robots.txt`, {
        status: 403,
        headers: { "content-type": "text/html", "cf-mitigated": "challenge" },
        body: "<title>Just a moment...</title>",
      });
    }
    const outcome = await runJobsIngest(
      { now: NOW, deadline: NOW + 120_000 },
      { seeds, spacing: {}, workers: 1, visa: false, feeds: false, workdayShardPace: true },
    );
    expect(outcome.stats).toMatchObject({ boards: 0, boardsFailed: 0 });
    expect(outcome.complete).toBe(false);
    expect(fakeNet.urls().filter((url) => url.endsWith("/robots.txt"))).toHaveLength(1);
  });
});

// ---------------------------------------------------------------- store

const raw = (id: string, over: Partial<RawJob> = {}): RawJob => ({
  externalId: id,
  company: "Acme",
  title: `Engineer ${id}`,
  location: "Austin, TX",
  remote: false,
  employmentType: null,
  postedAt: NOW - DAY,
  validThrough: null,
  url: `https://acme.wd1.myworkdayjobs.com/Ext/job/${id}`,
  text: "",
  hashKey: `Engineer ${id}`,
  ...over,
});

describe("list-only rows and day reads in the store", () => {
  const limits = { ...STORE_LIMITS };
  const scope = { source: "workday" as const, board: "acme.wd1/Ext" };
  beforeEach(async () => {
    await resetDb();
    await syncBoards(await getDb(), [{ ats: "workday", token: scope.board, company: "Acme" }]);
  });
  afterEach(() => {
    Object.assign(STORE_LIMITS, limits);
  });

  it("adds a list entry as a job only with the CI job database, marked so its post is read later", async () => {
    const db = await getDb();
    const list = [raw("1", { listingOnly: true })];
    expect((await saveJobs(db, scope, list, NOW, { snapshot: true })).added).toBe(0);
    Object.assign(STORE_LIMITS, { listOnlyRows: true });
    expect((await saveJobs(db, scope, list, NOW, { snapshot: true })).added).toBe(1);
    const [job] = await storedJobs(db);
    expect(job!.hash).toBe(listedOnlyHash(list[0]!));
    expect(job!.hash).not.toBe(contentHash(list[0]!));
    // Its post read later rewrites it.
    const post = raw("1", { text: "Build things." });
    expect((await saveJobs(db, scope, [post], NOW, { snapshot: true })).updated).toBe(1);
  });

  it("a day read closes nothing it didn't list; a full read does", async () => {
    const db = await getDb();
    await saveJobs(db, scope, [raw("1"), raw("2")], NOW, { snapshot: true });
    for (let run = 0; run < 3; run++)
      expect(
        (await saveJobs(db, scope, [raw("3")], NOW + run, { snapshot: true, incremental: true }))
          .closed,
      ).toBe(0);
    expect(await storedJobs(db)).toHaveLength(3);
    await saveJobs(db, scope, [raw("3")], NOW + 10, { snapshot: true });
    const closed = await saveJobs(db, scope, [raw("3")], NOW + 11, { snapshot: true });
    expect(closed.closed).toBe(2);
  });
});

// ---------------------------------------------------------------- collectors and merge

describe("collectors", () => {
  it("halves Workable by day and gives each source one collector", () => {
    const tokens = Array.from({ length: 400 }, (_, i) => `account-${i}`);
    const today = tokens.filter((token) => workableHalf(token, NOW));
    const tomorrow = tokens.filter((token) => workableHalf(token, NOW + DAY));
    expect(today.length).toBeGreaterThan(150);
    expect(today.length).toBeLessThan(250);
    expect(today.length + tomorrow.length).toBe(400);
    expect(today.some((token) => tomorrow.includes(token))).toBe(false);
    expect(collectorOf("workable", "x")).toBe(1);
    expect(collectorOf("greenhouse", "x")).toBe(2);
    expect(collectorOf("jazzhr", "x")).toBe(3);
    expect(collectorOf("workday", "acme.wd1/Ext")).toBe(4);
    expect(collectorOf("workday", "acme.wd5/Ext")).toBe(5);
    expect(collectorOf("jobtech", "feed")).toBe(6);
    expect(collectorOf("successfactors", "jobs.example.com")).toBe(6);
    expect(collectorOf("phenom", "careers.example.com/global/en")).toBe(6);
    expect(collectorOf("hrmos", "example")).toBe(6);
    expect(collects(1, NOW)("workable", today[0]!)).toBe(true);
    expect(collects(1, NOW)("workable", tomorrow[0]!)).toBe(false);
  });
});

describe("collect then merge, end to end on PGlite", () => {
  const SEEDS = [
    { ats: "greenhouse" as const, token: "vercel", company: "Vercel" },
    { ats: "workable" as const, token: "blueground", company: "Blueground" },
  ];
  let dir: string;

  function internet() {
    fakeNet.reset();
    for (const host of ["boards-api.greenhouse.io", "apply.workable.com", "remoteok.com"])
      fakeNet.resolve(host, "93.184.216.34");
    fakeNet.json(boardUrl("greenhouse", "vercel").toString(), GREENHOUSE_BOARD);
    fakeNet.json(boardUrl("workable", "blueground").toString(), WORKABLE_ACCOUNT);
    fakeNet.json("https://remoteok.com/api", REMOTE_OK_FEED);
  }

  async function titles() {
    const db = await getDb();
    const ids = (await storedJobs(db)).map((job) => job.id);
    return (await listingRows(db, ids))
      .map((row) => `${row.source}:${row.title}:${row.post.length > 0}`)
      .sort();
  }

  async function collectAll(now: number) {
    const db = await getDb();
    for (const id of [1, 2, 6] as const) {
      const file = path.join(dir, `c${id}`, `collector-${id}.jsonl`);
      rmSync(path.dirname(file), { recursive: true, force: true });
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, "");
      const outcome = await runJobsIngest(
        { now, deadline: now + 20_000 },
        {
          seeds: SEEDS,
          spacing: {},
          workers: 2,
          visa: false,
          himalayasPages: 0,
          collect: {
            sink: fileSink(db, file),
            // Collector 1 takes every Workable board here, whatever the day.
            only: (source, token) =>
              id === 1 ? source === "workable" : collects(id, now)(source, token),
          },
        },
      );
      endRecord(file, id, outcome.stats);
    }
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    dir = mkdtempSync(path.join(tmpdir(), "collect-"));
    await resetDb();
    internet();
  });
  afterEach(() => {
    vi.useRealTimers();
    rmSync(dir, { recursive: true, force: true });
  });

  it("stores what one run would store, and a second day sends only the list", async () => {
    // The single run, for comparison.
    await runJobsIngest(
      { now: NOW, deadline: NOW + 20_000 },
      { seeds: SEEDS, spacing: {}, workers: 2, visa: false, himalayasPages: 0, rebuild: false },
    );
    const single = await titles();
    expect(single.length).toBeGreaterThan(3);

    await resetDb();
    internet();
    await collectAll(NOW);
    // A collector the runner stopped mid-line: the good lines before it still count.
    const cut = path.join(dir, "c9", "collector-9.jsonl");
    mkdirSync(path.dirname(cut), { recursive: true });
    writeFileSync(
      cut,
      `${JSON.stringify({ k: "due", s: "greenhouse", t: "vercel", at: NOW })}\n{"k":"sa`,
    );
    const db = await getDb();
    // Nothing is written to the job tables before the merge.
    expect(await storedJobs(db)).toHaveLength(0);
    const merged = await applyCollected(db, collectFiles(dir), {
      seeds: SEEDS,
      deadline: NOW + 60_000,
      visa: false,
    });
    expect(merged).toMatchObject({ files: 4, cutShort: 1, errors: 0 });
    expect(await titles()).toEqual(single);

    // Day 2: same boards. Unchanged posts travel without their text and change nothing.
    vi.setSystemTime(NOW + DAY);
    await collectAll(NOW + DAY);
    const lines = readFileSync(path.join(dir, "c2", "collector-2.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as CollectRecord);
    const save = lines.find((line) => line.k === "save");
    expect(
      save && save.k === "save" && save.r.every((job) => job.text === "" && job.listingOnly),
    ).toBe(true);
    rmSync(cut);
    const again = await applyCollected(db, collectFiles(dir), {
      seeds: SEEDS,
      deadline: NOW + DAY + 60_000,
      visa: false,
    });
    expect(again).toMatchObject({ added: 0, updated: 0, closed: 0, cutShort: 0 });
    expect(await titles()).toEqual(single);
  });
});

// ---------------------------------------------------------------- board ids above 32,767

describe("board ids above the smallint range", () => {
  it("gives boards 32,768 to 65,534 their own safe, negative id ranges, and leaves the old ids alone", () => {
    expect(listingId(7, "abc")).toBe(7 * 2 ** 38 + (listingId(7, "abc") % 2 ** 38));
    for (const board of [1, 32_767, 32_768, 40_001, MAX_BOARD_ID]) {
      const id = listingId(board, `job-${board}`);
      const [low, high] = boardRange(board);
      expect(Number.isSafeInteger(id)).toBe(true);
      expect(id).toBeGreaterThanOrEqual(low);
      expect(id).toBeLessThanOrEqual(high);
      expect(boardOfId(id)).toBe(board);
      expect(boardOfId(low)).toBe(board);
      expect(boardOfId(high)).toBe(board);
      expect(listingIdOf(publicJobId(id))).toBe(id);
      for (const shard of [cardShard(id), linkShard(id), postShard(id)])
        expect(shard).toBeGreaterThanOrEqual(0);
    }
    expect(listingId(40_001, "x")).toBeLessThan(0);
    // An id from before keeps its public form.
    expect(publicJobId(5 * 2 ** 38 + 12_345)).toBe("00000000-0000-4000-8000-014000003039");
  });

  it("stores, finds and closes jobs on a board numbered above 32,767", async () => {
    await resetDb();
    const db = await getDb();
    await db.execute(sql`select setval('public.job_boards_id_seq', 40000)`);
    await syncBoards(db, [{ ats: "greenhouse", token: "wide", company: "Wide" }]);
    const scope = { source: "greenhouse" as const, board: "wide" };
    const jobs = ["1", "2"].map((id) =>
      raw(id, { url: `https://job-boards.greenhouse.io/wide/jobs/${id}`, hashKey: undefined }),
    );
    expect((await saveJobs(db, scope, jobs, NOW, { snapshot: true })).added).toBe(2);
    const stored = await storedJobs(db);
    expect(stored.map((job) => boardOfId(job.id))).toEqual([40_001, 40_001]);
    expect(stored.every((job) => job.id < 0)).toBe(true);
    expect((await jobsByIds(db, [stored[0]!.id])).map((job) => job.id)).toEqual([stored[0]!.id]);
    const rows = await listingRows(
      db,
      stored.map((job) => job.id),
    );
    expect(rows.map((row) => row.title).sort()).toEqual(["Engineer 1", "Engineer 2"]);
    expect(await removeJobs(db, [stored[0]!.id], NOW)).toBe(1);
    expect(await storedJobs(db)).toHaveLength(1);
  });
});
