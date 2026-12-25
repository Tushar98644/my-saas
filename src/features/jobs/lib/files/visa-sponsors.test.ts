import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { dataOfScan } from "@/features/board/lib/data";
import { prepareBoard } from "@/features/board/lib/search";
import { VISA_MARK } from "@/features/jobs/lib/facts/visa";
import { toMinutes } from "@/features/jobs/lib/store/codes";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import { TEST_ASSETS } from "@/lean/assets";
import type { Sponsor } from "@/lean/pages/visa-sponsors";
import { LIVE_SCRIPT } from "@/lean/paths";
import { resetEnvForTests } from "@/lib/env";
import { DAY_MS } from "@/lib/time";
import type { BoardInfo } from "./read";
import { localSink, type FileSink } from "./sink";
import {
  exportVisaSponsors,
  sponsorLines,
  SPONSORS_MANIFEST,
  sponsorsHiring,
} from "./visa-sponsors";

vi.mock("@/features/jobs/lib/match/visa-matches", () => ({
  VISA_REGISTER_NAMES: {
    "Northwind, Inc.": { us: ["NORTHWIND INC", "NORTHWIND LABS INC"], uk: ["Northwind UK Ltd"] },
    Harbour: { uk: ["Harbour Pay Limited"], sites: ["harbourpay"] },
    Fable: { us: ["FABLE INC"] },
    Quiet: { us: ["QUIET INC"] },
  },
}));

const NOW = Date.UTC(2026, 11, 24, 6);
const READ_AT = Date.UTC(2026, 11, 3);

const board = (id: number, company: string, token: string): BoardInfo => ({
  id,
  company,
  token,
  source: "greenhouse",
  startup: false,
  yc: null,
  lastFetchedAt: NOW,
});
const BOARDS = new Map(
  [
    board(1, "Northwind, Inc.", "northwind"),
    board(2, "Harbour", "harbourpay"),
    board(3, "Harbour", "harbour.wd3/Jobs"),
    board(4, "", "feed"),
    board(5, "Fable", "fable"),
    board(6, "Fable", "fablegames"),
    board(7, "Quiet", "quiet"),
  ].map((info) => [info.id, info]),
);

type Row = { board: number; places: string; visa?: number; company?: string };
const times = (n: number, row: Row) => Array.from({ length: n }, () => row);

function prepOf(rows: readonly Row[]) {
  const n = rows.length;
  const places = ["", "US", "GB", "DE"];
  const companies = ["", ...new Set(rows.flatMap(({ company }) => company ?? []))];
  const zeros = () => new Int32Array(n);
  return prepareBoard(
    dataOfScan({
      version: `test:${Math.random()}`,
      updatedAt: NOW,
      scan: {
        n,
        dicts: { company: companies, places, location: [""] },
        id: Float64Array.from(rows, (_, i) => (i + 1) * 1000),
        board: Uint16Array.from(rows, (row) => row.board),
        posted: Int32Array.from(rows, (_, i) => toMinutes(NOW - i * DAY_MS)),
        facts: Int32Array.from(rows, (row) => (row.visa ?? 0) << FACTS_SHIFT.visa),
        occ: zeros(),
        city: zeros(),
        grp: zeros(),
        urlHash: zeros(),
        company: Int32Array.from(rows, (row) => companies.indexOf(row.company ?? "")),
        places: Int32Array.from(rows, (row) => places.indexOf(row.places)),
        location: zeros(),
        skillAt: new Uint32Array(n + 1),
        skills: new Uint16Array(),
        payMin: new Float32Array(n),
        payMax: new Float32Array(n),
        payCode: new Uint16Array(n),
      },
      boardSource: (id) => BOARDS.get(id)?.source,
      boardCompany: (id) => BOARDS.get(id)?.company ?? "",
      boardStartup: () => false,
      skillNames: new Map(),
      visa: new Map([
        ["northwind", { ukSponsor: true, h1bYear: 2023 }],
        ["harbour", { ukSponsor: true, h1bYear: null }],
      ]),
      cards: async (of) =>
        new Map(of.map((row) => [row, { title: `Engineer ${row}`, location: "", posts: 1 }])),
    }),
    NOW,
  );
}

const RUN = {
  boards: BOARDS,
  meta: {
    visa: [
      ["northwind", true, 2023],
      ["harbour", true, null],
      ["fable", false, 2023],
      ["quiet", false, 2017],
    ] as [string, boolean, number | null][],
    registers: {
      readAt: READ_AT,
      approvals: [
        ["northwind", 41],
        ["fable", 9],
        ["quiet", 3],
      ] as [string, number][],
    },
  },
};

describe("the companies with a visa page", () => {
  it("counts what the posts say in each register's country, from the company's own career site", async () => {
    const { sponsors } = await sponsorsHiring(
      RUN,
      prepOf([
        ...times(3, { board: 1, places: "US", visa: VISA_MARK.degree }),
        { board: 1, places: "US", visa: VISA_MARK.offers },
        { board: 1, places: "US", visa: VISA_MARK.refuses },
        { board: 1, places: "US" },
        { board: 1, places: "GB", visa: VISA_MARK.degree },
        { board: 1, places: "DE", visa: VISA_MARK.offers },
        { board: 4, places: "US", visa: VISA_MARK.offers, company: "Northwind" },
      ]),
      NOW,
    );
    expect(sponsors).toHaveLength(1);
    expect(sponsors[0]).toMatchObject({
      slug: "northwind",
      name: "Northwind",
      us: { open: 6, offers: 1, refuses: 1, could: 4, year: 2023, petitions: 41 },
      uk: { open: 1, offers: 0, refuses: 0, could: 1 },
    });
    expect(sponsors[0]!.jobs).toHaveLength(5);
  });

  it("has no page under 5 jobs, for an old petition, or when two employers may share the name", async () => {
    const { sponsors, unsure } = await sponsorsHiring(
      RUN,
      prepOf([
        ...times(4, { board: 1, places: "US" }),
        ...times(9, { board: 7, places: "US" }),
        ...times(5, { board: 5, places: "US" }),
        ...times(5, { board: 6, places: "US" }),
      ]),
      NOW,
    );
    expect(sponsors).toEqual([]);
    expect(unsure).toEqual(["Fable"]);
  });

  it("keeps a namesake's jobs out where the company's own site is written down", async () => {
    const { sponsors } = await sponsorsHiring(
      RUN,
      prepOf([
        ...times(5, { board: 2, places: "GB" }),
        ...times(7, { board: 3, places: "GB", visa: VISA_MARK.offers }),
      ]),
      NOW,
    );
    expect(sponsors).toMatchObject([
      { slug: "harbour", uk: { open: 5, offers: 0, could: 0 }, jobs: [] },
    ]);
  });
});

const job = (at: number, place: string): Sponsor["jobs"][number] => ({
  id: `job-${at}`,
  title: `Software engineer ${at}`,
  company: "Northwind",
  companySlug: "",
  location: place,
  remote: false,
  postedAt: NOW - at * DAY_MS,
  url: "",
  source: "greenhouse",
  yc: null,
});
const northwind = (open = 40): Sponsor => ({
  slug: "northwind",
  name: "Northwind",
  us: {
    open,
    offers: 3,
    refuses: 5,
    could: 21,
    year: 2023,
    petitions: 1_241,
    names: ["NORTHWIND INC", "NORTHWIND LABS INC"],
  },
  jobs: [1, 2, 3].map((at) => job(at, "Austin, TX")),
});
const harbour: Sponsor = {
  slug: "harbour",
  name: "Harbour",
  uk: { open: 9, offers: 0, refuses: 0, could: 0, names: ["Harbour Pay Limited"] },
  jobs: [],
};

describe("finished visa sponsor pages", () => {
  let dir = "";
  let publicDir = "";
  let puts: string[] = [];
  let booked = 0;
  let sink: FileSink;

  beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.ottosensei.com");
    resetEnvForTests();
    publicDir = await mkdtemp(path.join(tmpdir(), "otto-visa-public-"));
    await mkdir(path.join(publicDir, "_l/a"), { recursive: true });
    await writeFile(path.join(publicDir, "_l/a/s.00000000.css"), "a{}");
  });
  beforeEach(async () => {
    puts = [];
    dir = await mkdtemp(path.join(tmpdir(), "otto-visa-"));
    const local = localSink(dir);
    sink = {
      begin: async (_bytes, files) => void (booked = files),
      put: (bucket, key, bytes, meta) => {
        puts.push(key);
        return local.put(bucket, key, bytes, meta);
      },
    };
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    resetEnvForTests();
    await rm(publicDir, { recursive: true, force: true });
  });

  const manifest = () => readFile(path.join(dir, "private", SPONSORS_MANIFEST)).catch(() => null);
  const run = async (sponsors: readonly Sponsor[], now = NOW) =>
    exportVisaSponsors(sink, {
      sponsors,
      readAt: READ_AT,
      companyPages: new Set(["northwind"]),
      lists: new Set(["visa-sponsorship/united-states"]),
      assets: TEST_ASSETS,
      previous: await manifest(),
      publicDir,
      now,
    });
  const html = (page: string) =>
    readFile(path.join(dir, "public/pages/visa-sponsors", `${page}.html`), "utf8");

  it("answers first, with the source, the year and the day the register was read", async () => {
    await run([northwind(), harbour]);
    const page = await html("northwind");
    expect(page).toContain("<h1>Does Northwind sponsor visas?</h1>");
    expect(page).toContain(
      "Yes, Northwind has sponsored H-1B visas before: USCIS approved 1,241 of its petitions in fiscal 2023, according to the H-1B Employer Data Hub, read on December 3, 2026.",
    );
    expect(page).toContain(
      "On December 24, 2026, Northwind has 40 open jobs in the United States on Otto Sensei. 3 posts offer visa sponsorship. 5 rule it out: no sponsorship, citizens only, or a security clearance. In the other 32 we found nothing about it.",
    );
    expect(page).toContain("is not a promise for one job");
    expect(page).toContain("filed as NORTHWIND INC or NORTHWIND LABS INC");
    expect(page).toMatch(/\/\?company=northwind&(?:amp;)?visa=1&(?:amp;)?job=job-1/);
    expect(page).toContain("/companies/northwind");
    expect(page).toContain("/jobs/visa-sponsorship/united-states");
    expect(page).not.toMatch(/JobPosting|greenhouse|Open Government/i);
    expect(page).toMatch(/<dt>petitions approved(<\/dt>)?<dd>1,241/);
    expect(page).toMatch(/<dt>fiscal year(<\/dt>)?<dd>2023/);
    expect(page).toContain("See the 21 jobs that could be sponsored");
    expect(page).toMatch(/\/\?company=northwind&(?:amp;)?visa=1&(?:amp;)?pro=/);
    expect(page).toContain("BreadcrumbList");
    const uk = await html("harbour");
    expect(uk).toContain(
      "Yes, Harbour has a licence to sponsor Skilled Worker visas in the UK: Harbour Pay Limited is on the Home Office register of licensed sponsors, read on December 3, 2026.",
    );
    expect(uk).toContain("Open Government Licence v3.0");
    expect(uk).toContain("None of its open jobs in the United Kingdom could be sponsored");
    expect(uk).not.toMatch(/H-1B Employer|\/companies\/harbour|visa-sponsorship\/united-kingdom/);
  });

  it("lists every company by country in the hub and the sitemap", async () => {
    await run([harbour, northwind()]);
    const hub = await html("index");
    expect(hub).toMatch(/\/visa-sponsors\/northwind"?>.*?<span>Northwind<\/span><small>21</);
    expect(hub).toMatch(/\/visa-sponsors\/harbour"?>.*?<span>Harbour<\/span><small>0</);
    expect(hub).toContain("See visa sponsorship jobs in the United States");
    expect(hub).not.toContain("See visa sponsorship jobs in the United Kingdom");
    const sitemap = await readFile(
      path.join(dir, "public/pages/visa-sponsors/sitemap.xml"),
      "utf8",
    );
    expect(sitemap).toContain("<loc>https://www.ottosensei.com/visa-sponsors/northwind</loc>");
  });

  it("writes a changed page when it is a week old, and sends people on from one that went", async () => {
    await run([northwind(), harbour]);
    const days: number[] = [];
    for (const day of [1, 2, 3, 4, 5, 6, 8, 8, 9, 10, 11, 12, 13, 14, 15]) {
      puts = [];
      await run([northwind(40 + day + days.length), harbour], NOW + day * DAY_MS);
      if (puts.some((key) => key.endsWith("/northwind.html"))) days.push(day);
    }
    expect(days).toEqual([8, 15]);
    for (const page of ["northwind", "harbour", "index"]) {
      const named = [...(await html(page)).matchAll(/\/_l\/a\/[\w.-]+\.(?:js|css)/g)];
      expect(named.map(([file]) => file)).toEqual([LIVE_SCRIPT]);
    }
    puts = [];
    await run([northwind()], NOW);
    expect(await html("harbour")).toContain('url=https://www.ottosensei.com/visa-sponsors"');
    puts = [];
    await run([northwind()], NOW);
    expect(puts.some((key) => key.includes("harbour"))).toBe(false);
  });

  it("books the writes it makes: three for a second run the same day", async () => {
    await run([northwind(), harbour]);
    expect([booked, puts.length]).toEqual([5, 5]);
    puts = [];
    await run([northwind(41), harbour]);
    expect([booked, puts.length]).toEqual([3, 3]);
  });

  it("tells a company's own page where its visa page is, and writes nothing from a half-read run", async () => {
    await run([northwind(), harbour]);
    const lineOf = sponsorLines(await manifest());
    expect(lineOf("northwind")).toEqual({
      path: "/visa-sponsors/northwind",
      text: "USCIS approved 1,241 H-1B petitions by Northwind in fiscal 2023.",
    });
    expect(lineOf("harbour")?.text).toBe(
      "Harbour is on the UK register of licensed visa sponsors.",
    );
    expect(lineOf("acme")).toBeNull();
    expect(sponsorLines(null)("northwind")).toBeNull();
    puts = [];
    await expect(run([])).rejects.toThrow("nothing was written");
    expect(puts).toEqual([]);
  });
});
