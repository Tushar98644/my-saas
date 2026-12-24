import { afterEach, describe, expect, it, vi } from "vitest";
import { FLAG, FULL_OR_PART, levelCode, toMinutes } from "@/features/jobs/lib/store/codes";
import { FACTS_SHIFT, HOT_HYBRID } from "@/features/jobs/lib/store/packs";
import { payCodeOf, type Pay } from "@/features/jobs/lib/facts/pay";
import { VISA_MARK } from "@/features/jobs/lib/facts/visa";
import {
  BOARD_LEVELS,
  EMPLOYMENT_TYPES,
  type EmploymentType,
  type Seniority,
} from "@/features/jobs/lib/types";
import { REGIONS } from "@/features/jobs/lib/files/regions";
import type { ScanData } from "@/features/jobs/lib/files/format";
import type { Db } from "@/db/client";
import { DAY_MS } from "@/lib/time";
import { boardHistory, boardJobOf, foldedRows, groupRepeats } from "./board";
import { usualPayOf, USUAL_MIN_N } from "./usual-pay";
import { buildCompanyIndex, companiesPage, companyDetail } from "./companies";
import type { BoardData } from "./data";
import { placesOf } from "./places";
import { WORK_KINDS } from "./kinds";
import {
  parseBoardQuery,
  parseCompaniesQuery,
  parsePlacesQuery,
  POSTED,
  WORKPLACES,
  type BoardQuery,
} from "./query";
import { histogramOf, openPart, salariesPage, salaryStats } from "./salaries";
import { parseSalariesQuery } from "./query";
import {
  countBoard,
  countryCodeOf,
  groupRows,
  prepareBoard,
  roleRankOf,
  searchBoard,
  whereTest,
  type RoleRank,
} from "./search";

const logos = vi.hoisted(() => ({ index: {} as Record<string, string> }));
vi.mock("@/features/companies/lib/facts/logos", async (original) => ({
  ...(await original<typeof import("@/features/companies/lib/facts/logos")>()),
  logoIndex: () => logos.index,
}));

const finished = vi.hoisted(() => new Set<string | null>());
vi.mock("@/features/jobs/lib/files/company-pages", () => ({
  hasCompanyPage: (slug: string | null) => finished.has(slug),
}));

const board = vi.hoisted(() => ({ data: null as unknown }));
vi.mock("./data", async (original) => ({
  ...(await original<typeof import("./data")>()),
  boardData: async () => board.data,
}));

const NOW = Date.UTC(2026, 11, 18, 12);
const BERLIN = 2950159;
const LONDON = 2643743;

type Row = {
  board?: number;
  daysAgo: number;
  level?: Seniority | null;
  remote?: boolean;
  hybrid?: boolean;
  flags?: number;
  places?: string;
  city?: number;
  location?: string;
  company?: string;
  skills?: number[];
  occ?: number;
  pay?: Pay;
  type?: EmploymentType;
  family?: number;
  rep?: number;
  visa?: number;
};

// Boards: 1 Acme (greenhouse), 2 Beta (lever), 3 hidden (Himalayas).
const BOARDS = new Map([
  [1, { source: "greenhouse", company: "Acme" }],
  [2, { source: "lever", company: "Beta Corp" }],
  [3, { source: "himalayas", company: "Hidden Inc" }],
]);

function dataOf(rows: readonly Row[]): BoardData {
  const n = rows.length;
  const dict = (values: string[]) => {
    const list = [""];
    const index = values.map((value) => {
      if (!value) return 0;
      let at = list.indexOf(value);
      if (at < 0) at = list.push(value) - 1;
      return at;
    });
    return { list, index };
  };
  const company = dict(rows.map((row) => row.company ?? ""));
  const places = dict(rows.map((row) => row.places ?? ""));
  const location = dict(rows.map((row) => row.location ?? ""));
  const skillAt = new Uint32Array(n + 1);
  const skills: number[] = [];
  rows.forEach((row, i) => {
    skillAt[i] = skills.length;
    skills.push(...(row.skills ?? []));
  });
  skillAt[n] = skills.length;
  const scan: ScanData = {
    n,
    dicts: { company: company.list, places: places.list, location: location.list },
    id: Float64Array.from(rows, (_, i) => (i + 1) * 1000),
    board: Uint16Array.from(rows, (row) => row.board ?? 1),
    posted: Int32Array.from(rows, (row) => toMinutes(NOW - row.daysAgo * DAY_MS)),
    facts: Int32Array.from(
      rows,
      (row) =>
        (row.flags ?? 0) |
        ((row.type ? EMPLOYMENT_TYPES.indexOf(row.type) + 1 : 0) << 6) |
        (row.remote ? FLAG.remote : 0) |
        (row.hybrid ? HOT_HYBRID : 0) |
        ((row.family ?? 0) << FACTS_SHIFT.family) |
        ((row.visa ?? 0) << FACTS_SHIFT.visa) |
        (levelCode(row.level === undefined ? "mid" : row.level) << FACTS_SHIFT.level),
    ),
    occ: Int32Array.from(rows, (row) => row.occ ?? 0),
    city: Int32Array.from(rows, (row) => row.city ?? 0),
    grp: new Int32Array(n),
    urlHash: new Int32Array(n),
    company: Int32Array.from(company.index),
    places: Int32Array.from(places.index),
    location: Int32Array.from(location.index),
    skillAt,
    skills: Uint16Array.from(skills),
    payMin: Float32Array.from(rows, (row) => row.pay?.min ?? 0),
    payMax: Float32Array.from(rows, (row) => row.pay?.max ?? 0),
    payCode: Uint16Array.from(rows, (row) => payCodeOf(row.pay ?? null)),
    ...(rows.some((row) => row.rep) ? { rep: Int32Array.from(rows, (row) => row.rep ?? 0) } : {}),
  };
  const rowOf = new Map([...scan.id].map((id, i) => [id, i]));
  return {
    version: `test:${Math.random()}`,
    updatedAt: NOW,
    scan,
    rowOf: (id) => rowOf.get(id) ?? -1,
    boardSource: (board) => BOARDS.get(board)?.source,
    boardCompany: (board) => BOARDS.get(board)?.company ?? "",
    boardStartup: (board) => board === 2,
    skillNames: new Map([
      [1, "go"],
      [2, "postgresql"],
      [3, "react"],
      [4, "typescript"],
      [5, "aws"],
      [6, "kubernetes"],
    ]),
    visa: new Map([["beta", { ukSponsor: true, h1bYear: null }]]),
    postings: async () => [],
    docRows: async () => new Int32Array(),
    cards: async (rows) => new Map(rows.map((row) => [row, { title: `Job ${row}`, location: "" }])),
    load: async () => {},
  };
}

const JOBS: Row[] = [
  { daysAgo: 0.2, level: "senior", places: "DE", city: BERLIN, skills: [1, 2, 3, 4, 5, 6] },
  { daysAgo: 3, remote: true, places: "g:europe", location: "Remote - Europe" },
  {
    board: 2,
    daysAgo: 10,
    hybrid: true,
    level: "senior",
    places: "GB",
    city: LONDON,
    location: "Hybrid - London",
    visa: VISA_MARK.degree,
  },
  { daysAgo: 40, remote: true, level: "junior", places: "US", location: "Remote - United States" },
  {
    board: 2,
    daysAgo: 1,
    remote: true,
    level: "lead",
    places: "*",
    location: "Remote",
    visa: VISA_MARK.offers,
  },
  { daysAgo: 1, flags: FLAG.copy, places: "DE", city: BERLIN },
  { daysAgo: 1, flags: FLAG.evergreen, places: "DE", city: BERLIN },
  { board: 3, daysAgo: 1, remote: true, places: "*" },
  { daysAgo: 4_000, places: "DE", city: BERLIN },
];

const query = (params: string): BoardQuery => {
  const parsed = parseBoardQuery(new URLSearchParams(params));
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.query;
};

function run(params: string, rows: readonly Row[] = JOBS, qRows: Uint8Array | null = null) {
  const prep = prepareBoard(dataOf(rows), NOW);
  const q = query(params);
  return {
    prep,
    result: searchBoard(prep, {
      query: q,
      qRows,
      where: whereTest(prep, q.where),
      now: NOW,
      cities: true,
    }),
  };
}

describe("the number of jobs", () => {
  it("is the same however long after the run it is asked, in any order", () => {
    const rows = [{ daysAgo: 3_649.9 }, { daysAgo: 2 }, { daysAgo: 3_650.1 }];
    const prep = prepareBoard(dataOf(rows), NOW);
    const total = (params: string, now: number) =>
      searchBoard(prep, { query: query(params), qRows: null, where: null, now }).total;
    for (const params of ["", "sort=pay"])
      for (const hours of [0, 6, 30]) expect(total(params, NOW + hours * 3_600_000)).toBe(2);
  });
});

describe("the search-box names' counts", () => {
  it("are the same from the rows that match alone as from every row", () => {
    const at = [
      { places: "DE", city: BERLIN, location: "Berlin, Germany" },
      { places: "DE", location: "Berlin, Germany" },
      { places: "US", location: "Berlin, NH" },
      { places: "GB", city: LONDON },
      { places: "GB", location: "London", remote: true },
      { places: "g:eu", location: "Remote, EU", remote: true },
      { location: "Main Campus" },
      {},
    ];
    const pays = [null, 60_000, 60_000, 90_000];
    const rows = Array.from({ length: 600 }, (_, i): Row => {
      const pay = pays[(i * 7) % 4];
      return {
        ...at[(i * 5) % at.length],
        board: (i % 3) + 1,
        daysAgo: (i * 37) % 97 === 0 ? 4_000 : (i * 37) % 97,
        rep: i % 5 === 0 ? 1 + (i % 9) : 0,
        occ: i % 2 ? 15_1252_00 : 0,
        flags: i % 11 === 0 ? FLAG.copy : 0,
        ...(pay ? { pay: { min: pay, max: pay, currency: "EUR", period: "year" } as Pay } : {}),
      };
    });
    const prep = prepareBoard(dataOf(rows), NOW);
    const groups = groupRows(prep);
    const words = [null, ...[2, 3, 50].map((of) => Uint8Array.from(rows, (_, i) => +(i % of < 1)))];
    const places = ["", "Remote", "Germany", "Berlin", "Berlin, Germany", "Berlin, US", "London"];
    const ranks = [null, { occupation: 151252, family: 0, only: true }];
    const totals = new Set<number>();
    for (const qRows of [...words, new Uint8Array(rows.length)])
      for (const place of [...places, "London, UK", "Atlantis", "Main Campus", "GB"])
        for (const rank of ranks) {
          const filters = { qRows, where: whereTest(prep, place), rank };
          const every = countBoard(prep, filters);
          expect(countBoard(prep, filters, groups), `${place} ${rank}`).toEqual(every);
          totals.add(every.total);
        }
    expect(totals.size).toBeGreaterThan(20);
  });
});

describe("a city by its everyday names", () => {
  const NEW_YORK = 5128581;
  const SAN_FRANCISCO = 5391959;
  const rows: Row[] = [
    { daysAgo: 1, places: "US", city: NEW_YORK },
    { daysAgo: 2, places: "US", location: "New York, NY" },
    { daysAgo: 3, places: "US", location: "Remote or NYC" },
    { daysAgo: 4, places: "US", city: SAN_FRANCISCO },
    { daysAgo: 5, places: "US", location: "South San Francisco, CA" },
    { daysAgo: 6, places: "GB", city: 2633352 },
    { daysAgo: 7, places: "GB", location: "York, UK" },
    { daysAgo: 8, places: "ZA", location: "East London" },
    { daysAgo: 9, places: "GB", location: "London" },
  ];
  const found = (where: string) => run(new URLSearchParams({ where }).toString(), rows).result.rows;

  it.each(["New York", "new york city", "NYC", "New York, US", "New York, NY"])(
    "%s finds New York City",
    (where) => {
      expect(found(where)).toEqual([0, 1, 2]);
    },
  );
  it.each(["San Francisco", "SF"])("%s finds San Francisco and its neighbour", (where) => {
    expect(found(where)).toEqual([3, 4]);
  });
  it("keeps a city apart from a longer name elsewhere", () => {
    expect(found("York")).toEqual([5, 6]);
    expect(found("London")).toEqual([8]);
  });
});

describe("public board search", () => {
  it("lists only openings any public page may show, newest first", () => {
    const { prep, result } = run("");
    expect(result.total).toBe(5);
    expect(result.rows).toEqual([0, 4, 1, 2, 3]);
    expect(result.newToday).toBe(2);
    expect(
      result.topCompanies.map(({ company, count }) => [prep.companyList[company]!.name, count]),
    ).toEqual([
      ["Acme", 3],
      ["Beta Corp", 2],
    ]);
    expect(result.topCities).toEqual([
      { city: LONDON, count: 1 },
      { city: BERLIN, count: 1 },
    ]);
    expect(run("where=berlin").result.topCities).toEqual([{ city: BERLIN, count: 1 }]);
    expect(run("visa=1").result.topCompanies.map((top) => top.count)).toEqual([2]);
    expect(prep.companies).toBe(2);
    expect(prep.countries).toBe(3);
    expect(result.facets).toEqual({
      posted: { any: 5, "24h": 2, "7d": 3, "30d": 4 },
      level: { junior: 1, mid: 1, senior: 2, lead: 1 },
      workplace: { remote: 3, hybrid: 1, onsite: 1 },
      region: {
        north_america: 2,
        latam: 1,
        europe: 4,
        middle_east: 1,
        africa: 1,
        south_asia: 1,
        east_asia: 1,
        southeast_asia_oceania: 1,
        russia: 1,
        other: 1,
      },
      pay: 0,
      visa: 2,
      type: {},
      role: { other: 5 },
      startup: 2,
      country: [
        { code: "DE", n: 1 },
        { code: "GB", n: 1 },
        { code: "US", n: 1 },
      ],
    });
  });

  it("counts and finds a job of either hours under both", () => {
    const either = { daysAgo: 1, flags: FULL_OR_PART << 6 };
    const rows: Row[] = [
      either,
      { daysAgo: 1, type: "full_time" },
      { daysAgo: 1, type: "contract" },
    ];
    const { result } = run("", rows);
    expect(result.facets.type).toEqual({ full_time: 2, part_time: 1, contract: 1 });
    expect(run("type=full_time", rows).result.total).toBe(2);
    expect(run("type=part_time", rows).result.total).toBe(1);
  });

  it("filters by job type, startup and country, each facet ignoring its own filter", () => {
    const typed: Row[] = [
      { daysAgo: 1, type: "full_time", places: "US", board: 2 },
      { daysAgo: 2, type: "full_time", places: "DE" },
      { daysAgo: 3, type: "contract", places: "US" },
      { daysAgo: 4, type: "internship", places: "GB", board: 2 },
      { daysAgo: 5, places: "US" },
    ];
    const all = run("", typed).result;
    expect(all.facets.type).toEqual({ full_time: 2, contract: 1, internship: 1 });
    expect(all.facets.startup).toBe(2);
    expect(all.facets.country).toEqual([
      { code: "US", n: 3 },
      { code: "DE", n: 1 },
      { code: "GB", n: 1 },
    ]);
    const full = run("type=full_time", typed).result;
    expect(full.rows).toEqual([0, 1]);
    expect(full.facets.type).toEqual({ full_time: 2, contract: 1, internship: 1 });
    expect(full.facets.country).toEqual([
      { code: "DE", n: 1 },
      { code: "US", n: 1 },
    ]);
    expect(run("type=contract,internship", typed).result.rows).toEqual([2, 3]);
    const startup = run("startup=1", typed).result;
    expect(startup.rows).toEqual([0, 3]);
    expect(startup.facets.startup).toBe(2);
    expect(startup.facets.type).toEqual({ full_time: 1, internship: 1 });
    const us = run("country=us", typed).result;
    expect(us.rows).toEqual([0, 2, 4]);
    expect(us.facets.country).toHaveLength(3);
    expect(run("country=DE,GB&startup=1", typed).result.rows).toEqual([3]);
    expect(run("where=germany&country=US", typed).result.total).toBe(0);
  });

  it("reads type, startup and country in one canonical form", () => {
    const parsed = parseBoardQuery(
      new URLSearchParams("country=us,de,US&type=internship,full_time&startup=true"),
    );
    expect(parsed.ok && parsed.canonical).toBe(
      "country=DE%2CUS&startup=1&type=full_time%2Cinternship",
    );
    expect(parseBoardQuery(new URLSearchParams("country=XX")).ok).toBe(false);
    expect(parseBoardQuery(new URLSearchParams("type=freelance")).ok).toBe(false);
  });

  it("counts each facet with every other filter but not its own", () => {
    const { result } = run("workplace=remote&level=senior,lead");
    expect(result.rows).toEqual([4]);
    expect(result.total).toBe(1);
    expect(result.facets.level).toEqual({ junior: 1, mid: 1, lead: 1 });
    expect(result.facets.workplace).toEqual({ remote: 1, hybrid: 1, onsite: 1 });
    expect(result.facets.posted.any).toBe(1);
  });

  it("keeps the jobs that state no level out of every level, under a choice of their own", () => {
    const rows: Row[] = [
      { daysAgo: 1, level: "mid" },
      { daysAgo: 2, level: null },
      { daysAgo: 3, level: null },
    ];
    expect(run("", rows).result.facets.level).toEqual({ mid: 1, unstated: 2 });
    expect(run("level=mid", rows).result.rows).toEqual([0]);
    expect(run("level=unstated", rows).result.rows).toEqual([1, 2]);
    expect(run("level=mid,unstated", rows).result.total).toBe(3);
  });

  it("filters by posted, region, visa and pay", () => {
    expect(run("posted=7d").result.rows).toEqual([0, 4, 1]);
    expect(run("posted=7d").result.facets.posted).toEqual({ any: 5, "24h": 2, "7d": 3, "30d": 4 });
    expect(run("region=north_america").result.rows).toEqual([4, 3]);
    expect(run("region=europe&workplace=onsite").result.rows).toEqual([0]);
    const visa = run("visa=1").result;
    expect(visa.rows).toEqual([4, 2]);
    expect(visa.facets.visa).toBe(2);
    expect(run("pay=1").result.total).toBe(0);
  });

  it("pages 20 at a time", () => {
    const many: Row[] = Array.from({ length: 45 }, (_, i) => ({ daysAgo: i / 10, places: "DE" }));
    expect(run("", many).result.rows).toHaveLength(20);
    expect(run("page=3", many).result.rows).toEqual([40, 41, 42, 43, 44]);
    expect(run("page=4", many).result.rows).toEqual([]);
  });

  it("finds a place by country code, country name or city", () => {
    expect(countryCodeOf("de")).toBe("DE");
    expect(countryCodeOf("Germany")).toBe("DE");
    expect(countryCodeOf("UK")).toBe("GB");
    expect(countryCodeOf("Berlin")).toBeNull();
    expect(run("where=germany").result.rows).toEqual([0, 1]);
    expect(run("where=de").result.rows).toEqual([0, 1]);
    expect(run("where=berlin").result.rows).toEqual([0]);
    expect(run("where=london, uk").result.rows).toEqual([2]);
    expect(run("where=atlantis").result.total).toBe(0);
  });

  it("keeps only the rows the q words found", () => {
    const qRows = new Uint8Array(JOBS.length);
    qRows[2] = 1;
    qRows[5] = 1;
    const { result } = run("q=engineer", JOBS, qRows);
    expect(result.rows).toEqual([2]);
    expect(result.facets.workplace).toEqual({ remote: 0, hybrid: 1, onsite: 0 });
  });

  it("shapes a job with no link, board or post", () => {
    const { prep } = run("");
    const job = boardJobOf(prep, 2, { title: "Designer", location: "Hybrid - London" }, NOW);
    expect(job).toEqual({
      id: "00000000-0000-4000-8000-000000000bb8",
      title: "Designer",
      company: "Beta Corp",
      companySlug: "beta",
      logo: null,
      place: "London, UK",
      country: "GB",
      workplace: "hybrid",
      level: "senior",
      type: null,
      pay: null,
      postedAt: new Date(toMinutes(NOW - 10 * DAY_MS) * 60_000).toISOString(),
      skills: [],
      isNew: false,
      visa: true,
    });
    const first = boardJobOf(prep, 0, { title: "Engineer", location: "" }, NOW);
    expect(first.skills).toEqual(["go", "postgresql", "react", "typescript", "aws"]);
    expect(first.place).toBe("Berlin, Germany");
    expect(first.isNew).toBe(true);
  });

  it("narrows to one company by slug, facets and all", () => {
    const { result } = run("company=beta");
    expect(result.rows).toEqual([4, 2]);
    expect(result.facets.workplace).toEqual({ remote: 1, hybrid: 1, onsite: 0 });
    expect(run("company=beta&workplace=remote").result.rows).toEqual([4]);
    expect(run("company=nope").result.total).toBe(0);
  });

  it("counts each choice as many as the search that takes it finds", () => {
    const levels = ["junior", "mid", "senior", "lead", null] as const;
    const types = ["full_time", "contract", "internship", undefined] as const;
    const spots = ["US", "DE", "GB", "IN", "g:europe", "*", ""];
    const many: Row[] = Array.from({ length: 180 }, (_, i) => ({
      board: 1 + (i % 2),
      daysAgo: [0.3, 2, 9, 45][i % 4]!,
      level: levels[i % 5]!,
      remote: i % 3 === 0,
      hybrid: i % 6 === 1,
      type: types[(i >> 1) % 4],
      family: i % 4,
      places: spots[i % 7]!,
      visa: i % 6 === 0 ? VISA_MARK.offers : 0,
      ...(i % 4 === 1
        ? { pay: { min: 50_000 + i, max: 60_000 + i, currency: "USD", period: "year" } }
        : {}),
    }));
    const prep = prepareBoard(dataOf(many), NOW);
    const found = (asked: BoardQuery) =>
      searchBoard(prep, { query: asked, qRows: null, where: null, now: NOW });
    for (const params of [
      "",
      "workplace=remote",
      "level=senior,lead&pay=1",
      "type=contract&country=US,DE",
      "posted=7d&startup=1",
      "region=europe&visa=1&level=mid",
      "workplace=hybrid,onsite&type=full_time&pay=1&startup=1",
    ]) {
      const asked = query(params);
      const { facets } = found(asked);
      const total = (choice: Partial<BoardQuery>) => found({ ...asked, ...choice }).total;
      const counted = [
        ...BOARD_LEVELS.map((level) => [facets.level[level] ?? 0, total({ level: [level] })]),
        ...WORKPLACES.map((place) => [facets.workplace[place], total({ workplace: [place] })]),
        ...EMPLOYMENT_TYPES.map((type) => [facets.type[type] ?? 0, total({ type: [type] })]),
        ...WORK_KINDS.map((role) => [facets.role[role] ?? 0, total({ role: [role] })]),
        ...POSTED.map((posted) => [facets.posted[posted], total({ posted })]),
        ...REGIONS.map((region) => [facets.region[region] ?? 0, total({ region: [region] })]),
        ...facets.country.map(({ code, n }) => [n, total({ country: [code] })]),
        [facets.pay, total({ pay: true })],
        [facets.visa, total({ visa: true })],
        [facets.startup, total({ startup: true })],
      ];
      expect([params, counted.map(([count]) => count)]).toEqual([
        params,
        counted.map(([, taken]) => taken),
      ]);
      expect(counted.filter(([count]) => count! > 0).length).toBeGreaterThan(8);
    }
  });
});

describe("board companies", () => {
  const COMPANIES: Row[] = [
    ...JOBS,
    {
      daysAgo: 2,
      company: "Deutsche Bank AG",
      places: "DE",
      city: BERLIN,
      skills: [1, 2],
      occ: 100,
    },
    { daysAgo: 12, company: "Deutsche Bank", places: "GB", city: LONDON, skills: [1, 2], occ: 100 },
    { daysAgo: 4, company: "Bankwell", remote: true, places: "US", skills: [1, 2, 6], occ: 100 },
    { daysAgo: 5, company: "Rock &amp; Roll", places: "US" },
    { daysAgo: 6, company: "Rock & Roll", places: "US" },
  ];
  const companiesQuery = (params: string) => {
    const parsed = parseCompaniesQuery(new URLSearchParams(params));
    if (!parsed.ok) throw new Error(parsed.message);
    return parsed.query;
  };
  const index = () => buildCompanyIndex(prepareBoard(dataOf(COMPANIES), NOW), NOW);
  const page = (params: string) => companiesPage(index(), companiesQuery(params), NOW);

  it("lists companies with open jobs, most jobs first, 24 a page", () => {
    const all = page("");
    expect(all.total).toBe(5);
    expect(all.pages).toBe(1);
    expect(all.companies.map((c) => [c.slug, c.jobs])).toEqual([
      ["acme", 3],
      ["beta", 2],
      ["deutsche-bank", 2],
      ["rock-and-roll", 2],
      ["bankwell", 1],
    ]);
    expect(all.companies[0]).toEqual({
      slug: "acme",
      name: "Acme",
      logo: null,
      jobs: 3,
      newThisWeek: 2,
      countries: 2,
      topPlaces: ["United States", "Berlin"],
      levels: { junior: 1, mid: 1, senior: 1 },
      remoteShare: 0.667,
      latestPostedAt: new Date(toMinutes(NOW - 0.2 * DAY_MS) * 60_000).toISOString(),
      roles: expect.any(Array),
      pay: null,
      startup: expect.any(Boolean),
    });
    expect(all.companies[1]!.name).toBe("Beta Corp");
    expect(all.companies[3]!.name).toBe("Rock & Roll");
    const prep = prepareBoard(dataOf(COMPANIES), NOW);
    const jobs = searchBoard(prep, {
      query: query("company=deutsche-bank"),
      qRows: null,
      where: null,
      now: NOW,
    });
    expect(jobs.rows).toEqual([9, 10]);
  });

  it("sorts by name or new, finds names by prefix or word, and narrows by region", () => {
    expect(page("sort=name").companies.map((c) => c.slug)).toEqual([
      "acme",
      "bankwell",
      "beta",
      "deutsche-bank",
      "rock-and-roll",
    ]);
    expect(page("sort=new").companies.map((c) => c.slug)).toEqual([
      "acme",
      "rock-and-roll",
      "beta",
      "deutsche-bank",
      "bankwell",
    ]);
    expect(page("q=bank").companies.map((c) => c.slug)).toEqual(["deutsche-bank", "bankwell"]);
    expect(page("q=eutsche").total).toBe(0);
    expect(page("q=rock %26 roll").companies.map((c) => c.slug)).toEqual(["rock-and-roll"]);
    const na = page("region=north_america");
    expect(na.companies.map((c) => [c.slug, c.jobs])).toEqual([
      ["rock-and-roll", 2],
      ["acme", 1],
      ["beta", 1],
      ["bankwell", 1],
    ]);
    expect(na.companies[1]!.topPlaces).toEqual(["United States"]);
    expect(page("page=2").companies).toEqual([]);
  });

  it("lists a company only when one job passes every filter, and counts companies per choice", () => {
    for (const base of [
      "",
      "level=senior",
      "workplace=remote",
      "country=US",
      "q=bank",
      "size=1-10",
    ]) {
      const { facets } = page(base);
      const total = (key: string, value: string) => page(`${base}&${key}=${value}`).total;
      const own = base.split("=")[0];
      for (const key of ["level", "workplace", "role", "type", "size"] as const)
        for (const [value, n] of Object.entries(facets![key]))
          if (own !== key)
            expect([base, key, value, total(key, value)]).toEqual([base, key, value, n]);
      if (own !== "country")
        for (const { code, n } of facets!.country)
          expect([base, code, total("country", code)]).toEqual([base, code, n]);
      expect([base, total("posted", "7d")]).toEqual([base, facets!.week]);
      for (const key of ["pay", "visa", "startup"] as const)
        expect([base, key, total(key, "1")]).toEqual([base, key, facets![key]]);
    }
    expect(page("level=senior").facets!.level).toEqual(page("").facets!.level);
    expect(page("page=2").facets).toBeUndefined();
    const senior = page("level=senior").companies.find((c) => c.slug === "acme")!;
    expect(senior.jobs).toBe(1);
  });

  it("opens one company with places, levels, days and similar companies", () => {
    const ix = index();
    const bank = companyDetail(ix, "deutsche-bank", NOW)!;
    const days = new Array<number>(30).fill(0);
    days[27] = 1;
    days[17] = 1;
    expect(bank).toEqual({
      slug: "deutsche-bank",
      name: "Deutsche Bank AG",
      logo: null,
      jobs: 2,
      newThisWeek: 1,
      countries: 2,
      places: [
        { name: "London", country: "GB", count: 1 },
        { name: "Berlin", country: "DE", count: 1 },
      ],
      levels: { mid: 2 },
      workplaces: { remote: 0, hybrid: 0, onsite: 2 },
      postedByDay: days,
      similar: [
        { slug: "bankwell", name: "Bankwell", logo: null, jobs: 1 },
        { slug: "acme", name: "Acme", logo: null, jobs: 3 },
      ],
      new30: 2,
      remoteShare: 0,
      placesAre: "cities",
      pay: null,
    });
    expect(companyDetail(ix, "nope", NOW)).toBeNull();
  });

  it("says which companies have a finished page, wherever they are named", () => {
    finished.add("bankwell");
    const ix = index();
    const listed = page("").companies.filter((company) => company.page);
    expect(listed.map(({ slug }) => slug)).toEqual(["bankwell"]);
    const { page: own, similar } = companyDetail(ix, "deutsche-bank", NOW)!;
    expect(own).toBeUndefined();
    expect(similar.map(({ page }) => page)).toEqual([true, undefined]);
    const row = ix.prep.companyList.findIndex(({ name }) => name === "Bankwell");
    const job = ix.prep.companyOf.indexOf(row);
    expect(boardJobOf(ix.prep, job, undefined, NOW).companyPage).toBe(true);
    finished.clear();
  });
});

const usd = (min: number, max: number, period: Pay["period"] = "year"): Pay => ({
  min,
  max,
  currency: "USD",
  period,
});
const eur = (min: number, max: number): Pay => ({ min, max, currency: "EUR", period: "year" });
const DEV = 150_125_200;
const DATA = 150_205_100;

const PAID: Row[] = [
  ...[120, 130, 140, 150, 160, 200].map((k, i) => ({
    daysAgo: i + 1,
    level: "senior" as const,
    places: "US",
    occ: DEV,
    pay: usd(k * 1000, (k + 20) * 1000),
  })),
  ...[80, 90, 100, 110].map((k, i) => ({
    daysAgo: 10 + i,
    places: "US",
    occ: DATA,
    pay: usd(k * 1000, (k + 10) * 1000),
  })),
  { daysAgo: 15, places: "US", occ: DATA, pay: usd(45, 55, "hour") },
  { daysAgo: 0.5, places: "DE", pay: eur(70_000, 80_000) },
  { daysAgo: 2.5, places: "DE", pay: eur(60_000, 70_000) },
  { daysAgo: 0.1, places: "US" },
];

describe("board pay", () => {
  it("filters, counts and shows the posted range", () => {
    const { prep, result } = run("pay=1", PAID);
    expect(result.total).toBe(13);
    expect(result.facets.pay).toBe(13);
    expect(run("", PAID).result.facets.pay).toBe(13);
    expect(run("level=senior", PAID).result.facets.pay).toBe(6);
    expect(boardJobOf(prep, 10, { title: "Analyst", location: "" }, NOW).pay).toEqual({
      min: 45,
      max: 55,
      currency: "USD",
      period: "hour",
    });
    expect(boardJobOf(prep, 13, { title: "Analyst", location: "" }, NOW).pay).toBeNull();
  });

  it("sorts by pay in the main currency, then other currencies, then the rest newest first", () => {
    const { result } = run("sort=pay", PAID);
    expect(result.rows).toEqual([5, 4, 3, 2, 1, 0, 9, 8, 10, 7, 6, 11, 12, 13]);
    const many: Row[] = Array.from({ length: 30 }, (_, i) => ({
      daysAgo: i / 10,
      places: "US",
      pay: i < 25 ? usd(50_000 + i * 1000, 60_000 + i * 1000) : undefined,
    }));
    expect(run("sort=pay&page=2", many).result.rows).toEqual([4, 3, 2, 1, 0, 25, 26, 27, 28, 29]);
  });

  it("gives the median yearly pay per level in the main currency, 5 jobs or more", () => {
    expect(run("", PAID).result.payByLevel).toEqual({
      senior: { median: 155_000, currency: "USD", n: 6 },
      mid: { median: 104_000, currency: "USD", n: 5 },
    });
    expect(run("where=germany", PAID).result.payByLevel).toEqual({});
  });

  it("gives a list of the whole world in dollars, and a place's in its own currency", () => {
    const berlin = Array.from({ length: 30 }, (_, i) => ({
      daysAgo: i + 1,
      level: "senior" as const,
      places: "DE",
      pay: eur(60_000 + i * 500, 80_000 + i * 500),
    }));
    const rows = [...PAID, ...berlin];
    expect(run("", rows).result.payByLevel.senior?.currency).toBe("USD");
    expect(run("where=germany", rows).result.payByLevel.senior?.currency).toBe("EUR");
    expect(run("sort=pay", rows).result.rows[0]).toBeLessThan(PAID.length);
    const few = [...berlin, { daysAgo: 1, places: "US", pay: usd(90_000, 110_000) }];
    expect(run("", few).result.payByLevel.senior?.currency).toBe("EUR");
  });
});

describe("salaries", () => {
  const stats = (params: string, rows: readonly Row[] = PAID) => {
    const parsed = parseSalariesQuery(new URLSearchParams(params));
    if (!parsed.ok) throw new Error(parsed.message);
    const prep = prepareBoard(dataOf(rows), NOW);
    return salaryStats(prep, {
      query: parsed.query,
      qRows: null,
      where: whereTest(prep, parsed.query.where),
    });
  };

  it("sums up one currency: quartiles, levels, countries, roles and a histogram", () => {
    const all = stats("");
    expect(all.currency).toBe("USD");
    expect(all.n).toBe(11);
    expect(all.currencies).toEqual([
      { currency: "USD", n: 11 },
      { currency: "EUR", n: 2 },
    ]);
    expect(all.median).toBe(130_000);
    expect(all.p25).toBe(104_500);
    expect(all.p75).toBe(155_000);
    expect(all.byLevel).toEqual({
      senior: { n: 6, median: 155_000, p25: 142_500, p75: 167_500 },
      mid: { n: 5, median: 104_000, p25: 95_000, p75: 105_000 },
    });
    expect(all.byCountry).toEqual([
      { country: "US", n: 11, median: 130_000, currency: "USD", localMedian: 130_000 },
    ]);
    expect(all.ratesAsOf).toBe("2026");
    expect(all.excluded).toBe(0);
    expect(all.roles).toEqual([
      { title: "Software developer", n: 6, median: 155_000 },
      { title: "Data scientist", n: 5, median: 104_000 },
    ]);
    expect(all.histogram).toHaveLength(10);
    expect(all.histogram.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(11);
    for (const [i, bucket] of all.histogram.entries()) {
      expect(bucket.to).toBeGreaterThan(bucket.from);
      if (i > 0) expect(bucket.from).toBe(all.histogram[i - 1]!.to);
    }
  });

  it("leaves the countries and all but 5 roles out unless every one is asked for", async () => {
    board.data = dataOf(PAID);
    const read = async (params: string) => {
      const parsed = parseSalariesQuery(new URLSearchParams(params));
      if (!parsed.ok) throw new Error(parsed.message);
      return salariesPage({} as Db, parsed.query, NOW);
    };
    const { byCountry, ...full } = await read("full=1");
    expect(byCountry).toHaveLength(1);
    expect(full).not.toHaveProperty("more");
    expect(await read("")).toEqual({ ...full, byCountry: [], more: { roles: 0, countries: 1 } });

    const roles = Array.from({ length: 15 }, (_, i) => ({ title: `Role ${i}`, n: 9, median: 1 }));
    const cut = openPart({ roles, byCountry });
    expect(cut).toEqual({
      roles: roles.slice(0, 5),
      byCountry: [],
      more: { roles: 10, countries: 1 },
    });
    expect(openPart({ roles: cut.roles, byCountry: [] })).not.toHaveProperty("more");
  });

  it("answers in the currency asked for, and hides medians under 5 jobs", () => {
    const euros = stats("currency=eur");
    expect(euros.currency).toBe("EUR");
    expect(euros.n).toBe(2);
    expect(euros.median).toBeNull();
    expect(euros.histogram).toEqual([]);
    expect(euros.byCountry).toEqual([
      { country: "US", n: 11, median: 119_600, currency: "USD", localMedian: 130_000 },
    ]);
    expect(stats("level=senior").byLevel).toEqual({
      senior: { n: 6, median: 155_000, p25: 142_500, p75: 167_500 },
    });
    expect(stats("where=germany").currency).toBe("EUR");
    expect(stats("currency=jpy").n).toBe(0);
  });

  it("reads its query in one canonical form", () => {
    const parsed = parseSalariesQuery(new URLSearchParams("currency=usd&level=senior,mid&q=Data"));
    expect(parsed.ok && parsed.canonical).toBe("currency=USD&level=mid%2Csenior&q=data");
    const full = parseSalariesQuery(new URLSearchParams("q=data&full=true"));
    expect(full.ok && full.canonical).toBe("full=1&q=data");
    expect(parseSalariesQuery(new URLSearchParams("currency=xyz")).ok).toBe(false);
  });

  it("buckets values evenly over the 2nd to 98th percentile", () => {
    const values = Float64Array.from({ length: 100 }, (_, i) => 50_000 + i * 1_000).sort();
    const buckets = histogramOf(values);
    expect(buckets[0]!.from).toBeLessThanOrEqual(52_000);
    expect(buckets[9]!.to).toBeGreaterThanOrEqual(147_000);
    expect(buckets.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(100);
  });
});

describe("board data quality", () => {
  it("picks one country for a job in several: its city's, its pay's, then the one its place names first", () => {
    const rows: Row[] = [
      { daysAgo: 1, places: "CA US", location: "Remote · Remote (United States | Canada)" },
      { daysAgo: 1, places: "CA US", pay: usd(100_000, 120_000) },
      { daysAgo: 1, places: "PA US", city: 4160021 },
      { daysAgo: 1, places: "SG US", location: "Remote" },
      { daysAgo: 1, places: "GB NL", location: "Remote · Netherlands" },
    ];
    const { prep } = run("", rows);
    const country = (row: number) =>
      boardJobOf(prep, row, { title: "Job", location: "" }, NOW).country;
    expect(country(0)).toBe("US");
    expect(country(1)).toBe("US");
    expect(country(2)).toBe("US");
    expect(country(3)).toBeNull();
    expect(country(4)).toBe("NL");
  });

  it("leaves on-target earnings and outliers out of medians and puts them last in Best pay", () => {
    const rows: Row[] = [
      ...PAID,
      {
        daysAgo: 0.3,
        level: "senior",
        places: "US",
        pay: { ...usd(900_000, 1_000_000), ote: true },
      },
      { daysAgo: 0.4, level: "senior", places: "US", pay: usd(500_000, 560_000) },
    ];
    const { prep, result } = run("", rows);
    expect(result.payByLevel.senior).toEqual({ median: 155_000, currency: "USD", n: 6 });
    expect(prep.payOdd[14]).toBe(1);
    expect(prep.payOdd[15]).toBe(1);
    const best = run("sort=pay", rows).result.rows;
    expect(best[0]).toBe(5);
    expect(best.indexOf(15)).toBeGreaterThan(best.indexOf(11));
    expect(boardJobOf(prep, 14, { title: "AE", location: "" }, NOW).pay?.ote).toBe(true);
  });

  it("puts a role query's own jobs first and keeps only them for a two-word role", () => {
    const data = 2;
    const support = 7;
    const rows: Row[] = [
      { daysAgo: 0.1, places: "US", family: support, occ: 150_123_200 },
      { daysAgo: 0.2, places: "US", family: data, occ: 150_205_101 },
      { daysAgo: 0.3, places: "US" },
      { daysAgo: 0.4, places: "US", family: data, occ: 150_204_100 },
    ];
    const rank = roleRankOf("data analyst")!;
    expect(rank).toEqual({ occupation: 1_502_051, family: data, only: true });
    const search = (r: RoleRank) =>
      searchBoard(prepareBoard(dataOf(rows), NOW), {
        query: query(""),
        qRows: null,
        where: null,
        now: NOW,
        rank: r,
      });
    expect(search(rank).rows).toEqual([1, 3]);
    expect(search(rank).total).toBe(2);
    expect(search({ ...rank, only: false }).rows).toEqual([1, 3, 0, 2]);
    expect(roleRankOf("stripe")).toBeNull();
    expect(roleRankOf("marketing")?.only).toBe(false);
  });

  it("shows a job posted again in other places as one row with a count", () => {
    const rows: Row[] = Array.from({ length: 6 }, (_, i) => ({
      daysAgo: i / 10,
      places: "US",
      company: "42 North Dental",
      ...(i === 2 ? { pay: usd(40_000, 50_000) } : {}),
    }));
    const { prep } = run("", rows);
    const titles = [
      "Dental Assistant",
      "Dental Assistant",
      "Dental Assistant - Quincy",
      "Hygienist",
      "Dental Assistant (m/w/d)",
      "Hygienist",
    ];
    const places = [
      "Chelmsford, MA",
      "Seekonk, MA",
      "Quincy, MA",
      "Derry, NH",
      "Derry, NH",
      "Derry, NH",
    ];
    const cards = new Map(rows.map((_, i) => [i, { title: titles[i]!, location: places[i]! }]));
    const shown = groupRepeats(prep, { before: [], rows: [0, 1, 2, 3], after: [4, 5] }, cards);
    expect(shown).toEqual([
      { row: 2, places: 3 },
      { row: 3, places: 0 },
    ]);
    expect(groupRepeats(prep, { before: [0], rows: [1, 3], after: [] }, cards)).toEqual([
      { row: 3, places: 0 },
    ]);
  });
});

describe("jobs whose place names no country", () => {
  const placed = (n: number, places: string): Row[] =>
    Array.from({ length: n }, () => ({ daysAgo: 1, places, location: places }));
  const campus: Row = { daysAgo: 1, location: "Main Campus" };

  it("are in their employer's one country, unless they are remote", () => {
    const rows = [...placed(20, "US"), campus, { ...campus, remote: true, location: "Remote" }];
    expect(run("country=US", rows).result.total).toBe(21);
    expect(run("region=north_america", rows).result.total).toBe(21);
  });

  it("stay without one when the employer is in several countries or says too little", () => {
    expect(run("country=US", [...placed(20, "US"), ...placed(2, "CA"), campus]).result.total).toBe(
      20,
    );
    expect(run("country=US", [...placed(19, "US"), campus]).result.total).toBe(19);
  });
});

describe("companies with a logo", () => {
  afterEach(() => {
    logos.index = {};
  });
  const rows: Row[] = [
    { daysAgo: 0.1, company: "Plain A" },
    { daysAgo: 0.2, company: "Pictured" },
    { daysAgo: 0.3, company: "Plain B" },
    { daysAgo: 1.1, company: "Plain A" },
    { daysAgo: 1.2, company: "Pictured" },
  ];

  it("lead within a day, and a newer day still comes first", () => {
    expect(run("", rows).result.rows).toEqual([0, 1, 2, 3, 4]);
    logos.index = { pictured: "1" };
    expect(run("", rows).result.rows).toEqual([1, 0, 2, 4, 3]);
  });

  it("lead among the jobs without pay in Best pay, never before one that posts pay", () => {
    logos.index = { pictured: "1" };
    const paid: Row = {
      daysAgo: 1.3,
      company: "Plain B",
      pay: { min: 90_000, max: 110_000, currency: "USD", period: "year" },
    };
    expect(run("sort=pay", [...rows, paid]).result.rows).toEqual([5, 1, 0, 2, 4, 3]);
  });

  it("leave every job on one page only", () => {
    logos.index = { pictured: "1" };
    const many: Row[] = Array.from({ length: 95 }, (_, i) => ({
      daysAgo: 0.01 + i * 0.02,
      company: i % 3 === 0 ? "Pictured" : `Plain ${i}`,
    }));
    const seen = [1, 2, 3, 4, 5].flatMap((page) => run(`page=${page}`, many).result.rows);
    expect(seen).toHaveLength(95);
    expect(new Set(seen).size).toBe(95);
  });

  const companiesQuery = (params: string) => {
    const parsed = parseCompaniesQuery(new URLSearchParams(params));
    if (!parsed.ok) throw new Error(params);
    return parsed.query;
  };

  it("lead the companies list by jobs and by newest, not from A to Z", () => {
    const list = (params: string) => {
      const index = buildCompanyIndex(prepareBoard(dataOf(rows), NOW), NOW);
      return companiesPage(index, companiesQuery(params), NOW).companies.map(
        (company) => company.name,
      );
    };
    logos.index = { "plain-b": "1" };
    expect(list("")).toEqual(["Plain B", "Plain A", "Pictured"]);
    expect(list("sort=new")[0]).toBe("Plain B");
    expect(list("sort=name")).toEqual(["Pictured", "Plain A", "Plain B"]);
  });
});

describe("repeats numbered in the scan", () => {
  const rows: Row[] = [
    { daysAgo: 1, places: "US", city: 5128581, rep: 1, pay: usd(90_000, 100_000) },
    { daysAgo: 2, places: "US", city: 4930956, rep: 1 },
    { daysAgo: 3, places: "US", city: 5391959, rep: 1, pay: usd(90_000, 100_000) },
    { daysAgo: 4, places: "GB", city: LONDON, rep: 1, level: "senior", pay: usd(90_000, 100_000) },
    { daysAgo: 5, places: "DE", city: BERLIN },
    { daysAgo: 6, places: "US", rep: 2, pay: usd(50_000, 60_000) },
    { daysAgo: 7, places: "US", rep: 2, pay: usd(70_000, 80_000) },
  ];

  it("lists each job once across all results and counts listings, not postings", () => {
    const { prep, result } = run("", rows);
    expect(prep.hasRep).toBe(true);
    expect(result.rows).toEqual([0, 4, 5, 6]);
    expect(result.total).toBe(4);
    expect(result.facets.posted.any).toBe(4);
    expect(result.folded.get(0)).toEqual([1, 2, 3]);
    expect(result.folded.has(5)).toBe(false);
    expect(foldedRows(prep, result)).toEqual([
      { row: 0, places: 3 },
      { row: 4, places: 0 },
      { row: 5, places: 0 },
      { row: 6, places: 0 },
    ]);
  });

  it("leads with the newest posting that matches the filters", () => {
    const { result } = run("level=senior", rows);
    expect(result.rows).toEqual([3]);
    expect(result.total).toBe(1);
  });

  it("borrows a folded posting's pay when the leader has none", () => {
    const { prep, result } = run("", rows.slice(1, 4));
    expect(foldedRows(prep, result)).toEqual([{ row: 0, places: 2, payFrom: 1 }]);
  });
});

describe("job history on the board", () => {
  const day = DAY_MS;
  it("says reposts, or a long time open, and nothing else", () => {
    expect(boardHistory(3, NOW - 50 * day, NOW)).toEqual({
      posts: 3,
      since: new Date(NOW - 50 * day).toISOString(),
    });
    expect(boardHistory(1, NOW - 31 * day, NOW)?.posts).toBe(1);
    expect(boardHistory(1, NOW - 10 * day, NOW)).toBeUndefined();
    expect(boardHistory(1, 0, NOW)).toBeUndefined();
  });
});

describe("pay against the usual pay", () => {
  const same = (k: number, extra: Partial<Row> = {}): Row => ({
    daysAgo: 1 + k / 10,
    level: "senior",
    occ: DEV,
    places: "US",
    pay: usd(100_000 + k * 1_000, 120_000 + k * 1_000),
    ...extra,
  });

  it("compares with the median of 10 or more jobs in the same role, level and currency", () => {
    const rows = [
      ...Array.from({ length: USUAL_MIN_N }, (_, k) => same(k)),
      same(0, { pay: usd(150_000, 170_000) }),
    ];
    const prep = prepareBoard(dataOf(rows), NOW);
    const usual = usualPayOf(prep, rows.length - 1);
    expect(usual).not.toBeNull();
    expect(usual!.n).toBe(USUAL_MIN_N + 1);
    expect(usual!.pct).toBeGreaterThan(20);
    expect(usual!.role).toMatch(/software developer/i);
  });

  it("says nothing under 10 jobs, for on-target earnings, or in another level", () => {
    const few = Array.from({ length: USUAL_MIN_N - 1 }, (_, k) => same(k));
    expect(usualPayOf(prepareBoard(dataOf(few), NOW), 0)).toBeNull();
    const rows = [
      ...Array.from({ length: USUAL_MIN_N }, (_, k) => same(k)),
      same(0, { level: "junior" }),
    ];
    expect(usualPayOf(prepareBoard(dataOf(rows), NOW), rows.length - 1)).toBeNull();
  });
});

describe("the map's cities", () => {
  const places = (params: string, rows: readonly Row[]) => {
    const parsed = parsePlacesQuery(new URLSearchParams(params));
    if (!parsed.ok) throw new Error(parsed.message);
    return placesOf(prepareBoard(dataOf(rows), NOW), parsed.query, null, NOW);
  };
  const salary = (min: number): Pay => ({ min, max: min, currency: "EUR", period: "year" }) as Pay;

  it("count each city's own jobs, companies and new ones", () => {
    const { total, inCities, cities, countries } = places("", JOBS);
    expect([total, inCities]).toEqual([5, 2]);
    expect(cities.map((c) => [c.slug, c.where, c.jobs, c.companies, c.week])).toEqual([
      ["london", "London, UK", 1, 1, 0],
      ["berlin", "Berlin, Germany", 1, 1, 1],
    ]);
    expect(countries.find((c) => c.code === "GB")).toEqual({
      code: "GB",
      jobs: 1,
      companies: 1,
      cities: 1,
    });
  });

  it("count a job posted in two cities once in each, and once in the total", () => {
    const { total, cities } = places("", [
      { daysAgo: 1, places: "DE", city: BERLIN, rep: 7 },
      { daysAgo: 2, places: "GB", city: LONDON, rep: 7 },
      { daysAgo: 3, places: "GB", city: LONDON, rep: 7 },
    ]);
    expect(total).toBe(1);
    expect(cities.map((c) => [c.slug, c.jobs])).toEqual([
      ["london", 1],
      ["berlin", 1],
    ]);
  });

  it("follow the filters, and say the usual pay only from five jobs up", () => {
    const paid = (n: number): Row[] =>
      Array.from({ length: n }, (_, i) => ({
        daysAgo: 1,
        places: "DE",
        city: BERLIN,
        pay: salary(60_000 + i * 1000),
      }));
    expect(places("", paid(4)).cities[0]!.pay).toBeNull();
    expect(places("", paid(5)).cities[0]!.pay).toEqual({ currency: "EUR", median: 62_000, n: 5 });
    expect(places("country=GB", JOBS).cities.map((c) => c.slug)).toEqual(["london"]);
    expect(places("workplace=remote", JOBS).cities).toEqual([]);
  });
});
