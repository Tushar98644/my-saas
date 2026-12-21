import { describe, expect, it } from "vitest";
import { FLAG, familyCode, packOccupation, toMinutes } from "@/features/jobs/lib/feed/codes";
import { readTitle } from "@/features/jobs/lib/feed/occupations";
import { searchWords } from "@/features/jobs/lib/feed/search-words";
import { FACTS_SHIFT, MAP_DOCS } from "@/features/jobs/lib/feed/packs";
import { payCodeOf } from "@/features/jobs/lib/feed/pay";
import { SENIORITIES, type Seniority } from "@/features/jobs/lib/feed/types";
import { DAY_MS } from "@/lib/time";
import { boardPageOf } from "./board";
import type { BoardData } from "./data";
import { moreRows } from "./more";
import { parseBoardQuery, parseSuggestQuery } from "./query";
import { salaryStats } from "./salaries";
import { qRowsFor } from "./postings";
import { prepareBoard, whereTest } from "./search";
import { editsBetween, suggestions } from "./suggest";
import { understand } from "./understand";

const NOW = Date.UTC(2026, 11, 18, 12);
const LONDON_UK = 2643743;
const LONDON_CA = 6058560;
const NEW_YORK = 5128581;
const BERLIN = 2950159;
const MUNICH = 2867714;

type Job = {
  title: string;
  company?: string;
  city?: number;
  location?: string;
  places?: string;
  remote?: boolean;
  level?: Seniority;
  pay?: number;
  rep?: number;
  daysAgo?: number;
};

// A run whose words, occupations and kinds of role are read from each title as the real index reads them.
function dataOf(jobs: readonly Job[]): BoardData {
  const n = jobs.length;
  const dict = (values: string[]) => {
    const list = ["", ...new Set(values.filter(Boolean))];
    return { list, index: Int32Array.from(values, (value) => list.indexOf(value)) };
  };
  const company = dict(jobs.map((job) => job.company ?? "Acme"));
  const places = dict(jobs.map((job) => job.places ?? ""));
  const location = dict(jobs.map((job) => job.location ?? ""));
  const pay = jobs.map((job) =>
    job.pay ? { min: job.pay, max: job.pay, currency: "USD", period: "year" as const } : null,
  );
  const ids = jobs.map((_, i) => (i + 1) * 1000);
  const texts = jobs.map((job) =>
    searchWords(`${job.title} ${job.company ?? "Acme"} ${job.location ?? ""}`).split(" "),
  );
  return {
    version: `test:${Math.random()}`,
    updatedAt: NOW,
    scan: {
      n,
      dicts: { company: company.list, places: places.list, location: location.list },
      id: Float64Array.from(ids),
      board: new Uint16Array(n).fill(1),
      posted: Int32Array.from(jobs, (job) => toMinutes(NOW - (job.daysAgo ?? 1) * DAY_MS)),
      facts: Int32Array.from(
        jobs,
        (job) =>
          (job.remote ? FLAG.remote : 0) |
          (familyCode(readTitle(job.title).family) << FACTS_SHIFT.family) |
          (SENIORITIES.indexOf(job.level ?? "mid") << FACTS_SHIFT.level),
      ),
      occ: Int32Array.from(jobs, (job) => packOccupation(readTitle(job.title).occupation)),
      city: Int32Array.from(jobs, (job) => job.city ?? 0),
      grp: new Int32Array(n),
      urlHash: new Int32Array(n),
      company: company.index,
      places: places.index,
      location: location.index,
      skillAt: new Uint32Array(n + 1),
      skills: new Uint16Array(0),
      payMin: Float32Array.from(pay, (p) => p?.min ?? 0),
      payMax: Float32Array.from(pay, (p) => p?.max ?? 0),
      payCode: Uint16Array.from(pay, (p) => payCodeOf(p)),
      ...(jobs.some((job) => job.rep) ? { rep: Int32Array.from(jobs, (job) => job.rep ?? 0) } : {}),
    },
    rowOf: (id) => ids.indexOf(id),
    boardSource: () => "greenhouse",
    boardCompany: () => "Acme",
    boardStartup: () => false,
    skillNames: new Map(),
    visa: new Map(),
    docsOf: async (word) =>
      texts.flatMap((words, i) => (words.some((w) => w.startsWith(word)) ? [i] : [])),
    chunkIds: async (chunk) => ids.slice(chunk * MAP_DOCS, (chunk + 1) * MAP_DOCS),
    cards: async (wanted) =>
      new Map(
        wanted.map((id) => {
          const job = jobs[ids.indexOf(id)]!;
          return [id, { title: job.title, location: job.location ?? "", posts: 1 }];
        }),
      ),
  };
}

const times = (n: number, job: Job): Job[] => Array.from({ length: n }, () => job);

const JOBS: Job[] = [
  ...times(6, { title: "Software Engineer", places: "DE", city: BERLIN, pay: 120_000 }),
  ...times(3, { title: "Software Engineer", places: "US", city: NEW_YORK, remote: true }),
  ...times(4, { title: "Nurse", places: "GB", city: LONDON_UK, location: "London" }),
  { title: "Nurse", places: "CA", city: LONDON_CA, location: "London, Ontario" },
  { title: "Nurse", places: "GB", location: "Londonderry" },
  ...times(3, { title: "Data Analyst", places: "US", location: "New York, NY", pay: 90_000 }),
  { title: "Data Analyst", places: "DE", city: MUNICH },
  { title: "Teller", company: "Bank of London", places: "GB" },
  { title: "Chief of Staff", company: "Stripe", places: "US" },
  ...times(3, { title: "Mobile Engineer", company: "Stripe", places: "US" }),
];

const prepOf = (jobs: readonly Job[] = JOBS) => prepareBoard(dataOf(jobs), NOW);

const pageOf = (params: Record<string, string>, prep = prepOf()) => {
  const parsed = parseBoardQuery(new URLSearchParams(params));
  if (!parsed.ok) throw new Error(parsed.message);
  return boardPageOf(null as never, prep, parsed.query, NOW);
};

const suggest = (field: "what" | "where", q: string, prep = prepOf()) =>
  suggestions(prep.data, prep, { field, q }, NOW);

describe("suggestions", () => {
  it("offers names the typed words start, with the count and pay each search gives", async () => {
    const prep = prepOf();
    let seen = 0;
    for (const field of ["what", "where"] as const)
      for (const q of ["", "s", "e", "n", "b", "da", "lon", "new", "stri", "ger"]) {
        const items = await suggest(field, q, prep);
        expect(items.length).toBeLessThanOrEqual(8);
        for (const item of items) {
          seen++;
          const params = { [field === "what" ? "q" : "where"]: item.value };
          expect({ ...item, count: (await pageOf(params, prep)).total }).toEqual(item);
          expect(item.count).toBeGreaterThan(0);
          if (item.kind !== "role") expect(item.pay).toBeUndefined();
          else {
            const stats = salaryStats(prep, {
              query: { q: item.value, where: "", region: [], level: [], currency: "" },
              qRows: await qRowsFor(prep.data, item.value),
              where: null,
            });
            expect(item.pay?.median ?? null).toBe(stats.median);
          }
        }
      }
    expect(seen).toBeGreaterThan(20);
  });

  it("gives pay only from as many jobs as the salaries page asks for", async () => {
    const [engineer] = await suggest("what", "software e");
    expect(engineer).toEqual({
      kind: "role",
      label: "Software engineer",
      value: "Software engineer",
      count: 9,
      pay: { median: 120_000, currency: "USD", n: 6 },
    });
    const [analyst] = await suggest("what", "data an");
    expect(analyst).toMatchObject({ label: "Data analyst", count: 4 });
    expect(analyst!.pay).toBeUndefined();
  });

  it.each([
    ["what", "swe", "Software engineer"],
    ["what", "engineer", "Engineer"],
    ["what", "nurses", "Nurse"],
    ["what", "str", "Stripe"],
    ["what", "lond", "Bank of London"],
    ["where", "nyc", "New York, NY"],
    ["where", "uk", "United Kingdom"],
    ["where", "us", "United States"],
    ["where", "mün", "Munich, Germany"],
    ["where", "remo", "Remote"],
    ["where", "lon", "London, UK"],
  ] as const)("%s %s offers %s first", async (field, q, label) => {
    expect((await suggest(field, q))[0]?.label).toBe(label);
  });

  it("offers nothing for text no name starts with", async () => {
    for (const q of ["zzzz", "+++", "%_", "'; drop table", "東京", "<script>"]) {
      expect(await suggest("what", q)).toEqual([]);
      expect(await suggest("where", q)).toEqual([]);
    }
    expect(await suggest("what", "londonx")).toEqual([]);
  });
});

describe("suggest query", () => {
  const parse = (params: string) => parseSuggestQuery(new URLSearchParams(params));
  it("writes one canonical form and refuses what it can't use", () => {
    const parsed = parse("q=%20New%20%20York%20&field=where&x=1");
    expect(parsed.ok && parsed.canonical).toBe("field=where&q=new+york");
    expect(parse("field=what&q=")).toMatchObject({ ok: true, canonical: "field=what" });
    for (const bad of ["", "field=who", "q=a", "field=what&field=what", "field=what&q=a&q=b"])
      expect(parse(bad).ok).toBe(false);
    expect(parse(`field=what&q=${"a".repeat(61)}`).ok).toBe(false);
  });
});

describe("a role and a place in one box", () => {
  const read = (q: string, where = "") => {
    const found = understand(prepOf(), { q, where });
    return found ? [found.what, found.where] : null;
  };

  it.each([
    ["nurse london", "nurse", "London, UK"],
    ["nurse in london", "nurse", "London, UK"],
    ["nurse, london", "nurse", "London, UK"],
    ["nurse jobs london", "nurse", "London, UK"],
    ["data analyst new york", "data analyst", "New York, NY"],
    ["engineer remote", "engineer", "Remote"],
    ["engineer nyc", "engineer", "New York, NY"],
    ["nurse london ontario", "nurse", "London, Canada"],
    ["engineer portland or", "engineer", "Portland, OR"],
    ["engineer san francisco ca", "engineer", "San Francisco, CA"],
    ["engineer berlin germany", "engineer", "Berlin, Germany"],
    ["engineer uk", "engineer", "United Kingdom"],
  ])("%s is %s in %s", (q, what, where) => {
    expect(read(q)).toEqual([what, where]);
  });

  it.each([
    "nurse",
    "london",
    "new york",
    "nurse londonderryx",
    "chief of staff",
    "bank of london",
    "teller bank of london",
    "engineer mobile",
    "engineer it",
    "remote",
    "in london",
    "",
    "+ +",
  ])("%s stays whole", (q) => {
    expect(read(q)).toBeNull();
  });

  it("leaves a query with its own place alone", () => {
    expect(read("nurse london", "berlin")).toBeNull();
  });

  it("searches the two parts, London in the UK and never Londonderry or Ontario", async () => {
    const page = await pageOf({ q: "nurse london" });
    expect(page.total).toBe(4);
    expect(page.understood).toEqual({ what: "nurse", where: "London, UK" });
    expect((await pageOf({ q: "nurse", where: "London, UK" })).total).toBe(4);
    expect((await pageOf({ q: "nurse london ontario" })).total).toBe(1);
    expect((await pageOf({ q: "nurse" })).understood).toBeUndefined();
    expect((await pageOf({ q: "data analyst new york" })).total).toBe(3);
    expect((await pageOf({ q: "engineer remote" })).total).toBe(3);
  });

  it("stays quick on odd and long text", () => {
    for (const q of ["a ".repeat(50), "london ".repeat(14), "\u0000 \uffff", "(((( ))))"])
      expect(() => read(q)).not.toThrow();
  });
});

describe("did you mean", () => {
  it.each([
    ["enginer", "engineer"],
    ["sofware enginer", "software engineer"],
    ["nusre", "nurse"],
    ["stirpe", "stripe"],
    ["enginer berlin", "engineer berlin"],
  ])("%s gives %s", async (q, fixed) => {
    const page = await pageOf({ q });
    expect(page.didYouMean).toBe(fixed);
    expect((await pageOf({ q: fixed })).total).toBeGreaterThan(0);
  });

  it.each(["engineer", "chief of staff", "teller", "zzzzzz", "eng", "nurse berlin"])(
    "says nothing for %s",
    async (q) => {
      expect((await pageOf({ q })).didYouMean).toBeUndefined();
    },
  );

  it("only offers a search with jobs under the same filters", async () => {
    expect((await pageOf({ q: "enginer", country: "GB" })).didYouMean).toBeUndefined();
    expect((await pageOf({ q: "enginer", country: "DE" })).didYouMean).toBe("engineer");
  });

  it("counts edits, a swap as one", () => {
    expect(editsBetween("enginer", "engineer", 2)).toBe(1);
    expect(editsBetween("nusre", "nurse", 1)).toBe(1);
    expect(editsBetween("kitten", "sitting", 3)).toBe(3);
    expect(editsBetween("abc", "xyzuv", 1)).toBe(2);
  });
});

describe("filters to remove", () => {
  it("names each filter whose removal gives jobs, with that search's count", async () => {
    const asked = { q: "nurse", where: "berlin", level: "mid", pay: "1" };
    expect((await pageOf(asked)).relax).toBeUndefined();
    const params: Record<string, string> = { q: "nurse", where: "london", level: "senior" };
    const page = await pageOf(params);
    expect(page.total).toBe(0);
    expect(page.relax).toEqual([{ filter: "level", count: 5 }]);
    expect((await pageOf({ q: "nurse", where: "london" })).total).toBe(5);
  });

  it("counts repeats once, gives the best first, and says nothing when there are jobs", async () => {
    const prep = prepOf([
      ...times(3, { title: "Nurse", places: "DE", city: BERLIN, rep: 1 }),
      { title: "Nurse", places: "DE", city: BERLIN },
      { title: "Lawyer", places: "GB", city: LONDON_UK },
    ]);
    const page = await pageOf({ country: "DE", role: "legal" }, prep);
    expect(page.relax).toEqual([
      { filter: "role", count: 2 },
      { filter: "country", count: 1 },
    ]);
    expect((await pageOf({ country: "DE" }, prep)).total).toBe(2);
    expect((await pageOf({ country: "DE" }, prep)).relax).toBeUndefined();
  });
});

describe("kinds of role", () => {
  it("filters by them and counts them without their own filter", async () => {
    const all = await pageOf({});
    const data = await pageOf({ role: "data" });
    expect(data.total).toBe(4);
    expect(all.facets.role.data).toBe(4);
    expect(data.facets.role).toEqual(all.facets.role);
    const both = await pageOf({ role: "engineering,data" });
    expect(both.total).toBe(all.facets.role.data! + all.facets.role.engineering!);
  });

  it("has one canonical form", () => {
    const parse = (params: string) => parseBoardQuery(new URLSearchParams(params));
    const parsed = parse("role=product,data,product");
    expect(parsed.ok && parsed.canonical).toBe("role=data%2Cproduct");
    expect(parse("role=wizard").ok).toBe(false);
  });
});

describe("a place with its country", () => {
  it("reads a US state before a country of the same letters, and Remote as every remote job", () => {
    const jobs: Job[] = [
      { title: "A", places: "US", city: 5391959 },
      { title: "B", places: "CA", city: LONDON_CA },
      { title: "C", remote: true, places: "DE", location: "Germany" },
    ];
    const prep = prepOf(jobs);
    const rows = (where: string) => {
      const test = whereTest(prep, where)!;
      return jobs.flatMap((job, i) => (test(i) ? [job.title] : []));
    };
    expect(rows("San Francisco, CA")).toEqual(["A"]);
    expect(rows("London, CA")).toEqual(["B"]);
    expect(rows("London, UK")).toEqual([]);
    expect(rows("remote")).toEqual(["C"]);
  });
});

describe("jobs like this one", () => {
  it("puts the same occupation first, then level, then place, without its own repeats", () => {
    const prep = prepOf([
      { title: "Data Analyst", places: "DE", city: BERLIN, rep: 1 },
      { title: "Data Analyst", places: "DE", city: BERLIN, rep: 1, company: "Acme" },
      { title: "Data Engineer", places: "DE", city: BERLIN, company: "B" },
      { title: "Data Analyst", places: "US", city: NEW_YORK, level: "senior", company: "C" },
      { title: "Data Analyst", places: "US", city: NEW_YORK, company: "D" },
      { title: "Data Analyst", places: "DE", city: MUNICH, company: "E" },
      { title: "Data Analyst", places: "DE", city: BERLIN, company: "F", daysAgo: 91 },
      { title: "Nurse", places: "DE", city: BERLIN, company: "G" },
      { title: "Nurse", places: "DE", city: BERLIN },
    ]);
    expect(moreRows(prep, 0)).toEqual({ similar: [5, 4, 3, 2], company: [8] });
  });
});
