import { describe, expect, it } from "vitest";
import { mapParams } from "@/features/board/components/map/use-places";
import { EMPTY_QUERY, queryParams } from "@/features/board/components/data/types";
import {
  companiesFrom,
  companiesParams,
} from "@/features/board/components/companies/use-companies";
import { commonQuestions, filtersOf } from "@/features/jobs/lib/files/ready-answers";
import type { BoardFacets } from "./search";
import {
  parseBoardQuery,
  parseCompaniesQuery,
  parsePlacesQuery,
  parseSalariesQuery,
} from "./query";
import {
  cityFile,
  cityJobs,
  companyFile,
  companyShard,
  maybeReady,
  OLD_SIZES,
  READY_SIZES,
  readyFile,
  stillFresh,
  type ReadyName,
} from "./ready";
import {
  countedSuggestions,
  packKeys,
  unpackKeys,
  type CountedEntry,
  type Key,
  type SuggestFile,
} from "./suggest-match";

const FACETS: BoardFacets = {
  posted: { any: 9, "24h": 1, "7d": 3, "30d": 9 },
  level: { senior: 4, mid: 5 },
  workplace: { remote: 3, hybrid: 2, onsite: 4 },
  region: { europe: 4 },
  pay: 4,
  visa: 1,
  type: { full_time: 8 } as BoardFacets["type"],
  startup: 2,
  country: [
    { code: "US", n: 5 },
    { code: "DE", n: 4 },
  ],
  role: { sales: 5, data: 0 } as BoardFacets["role"],
};

const entry = (kind: CountedEntry["kind"], label: string, count: number): CountedEntry => ({
  kind,
  label,
  weight: count,
  popular: true,
  count,
});
function keysOf(...entries: CountedEntry[]): Key<CountedEntry>[] {
  return entries.flatMap((each) =>
    each.label
      .toLowerCase()
      .split(" ")
      .map((_, at, words) => ({
        text: words.slice(at).join(" "),
        entry: each,
        first: at === 0,
        exact: false,
      })),
  );
}
const NAMES: SuggestFile = {
  at: 0,
  what: packKeys(
    keysOf(
      entry("role", "Software engineer", 50),
      entry("role", "C++ developer", 9),
      entry("company", "Acme", 4),
    ),
  ),
  where: packKeys(keysOf(entry("city", "Berlin, Germany", 7), entry("country", "Germany", 8))),
};
const LISTS = ["remote-registered-nurse/canada", "visa-sponsorship/canada", "chef/berlin"];
const questions = commonQuestions(
  FACETS,
  NAMES,
  LISTS.map((page) => filtersOf(page)!),
);

describe("ready answers", () => {
  it("are written under the very words the API and the browser use", () => {
    const parse = {
      board: parseBoardQuery,
      companies: parseCompaniesQuery,
      places: parsePlacesQuery,
      salaries: parseSalariesQuery,
    };
    for (const name of Object.keys(questions) as ReadyName[]) {
      expect(questions[name]).toContain("");
      for (const asked of questions[name]) {
        const parsed = parse[name](new URLSearchParams(asked));
        expect(parsed).toMatchObject({ ok: true, canonical: asked });
        if (!parsed.ok) continue;
        if (name === "board") expect(queryParams({ ...EMPTY_QUERY, ...parsed.query })).toBe(asked);
        if (name === "places") expect(mapParams({ ...EMPTY_QUERY, ...parsed.query })).toBe(asked);
        if (name === "companies") {
          const page = Number(new URLSearchParams(asked).get("page") ?? "1");
          expect(companiesParams(companiesFrom(`?${asked}`), page)).toBe(asked);
        }
      }
    }
  });

  it("cover each filter, the usual pairs, titles and places", () => {
    for (const asked of [
      "role=sales",
      "country=DE",
      "posted=24h",
      "role=sales&workplace=remote",
      "q=software+engineer",
      "q=c%2B%2B+developer",
      "where=berlin%2C+germany",
      // The job list pages' own.
      "country=CA&q=registered+nurse&workplace=remote",
      "country=CA&visa=1",
      "q=chef&where=berlin%2C+germany",
    ])
      expect(questions.board).toContain(asked);
    // From page 2 a search is part of Pro: no public file holds one.
    expect(questions.board.join()).not.toContain("page=");
    expect(questions.board).not.toContain("role=data");
    expect(questions.board).not.toContain("q=acme");
    expect(questions.salaries).toContain("q=software+engineer");
    // Every role and country is for an account.
    expect(questions.salaries.join()).not.toContain("full");
    expect(maybeReady("salaries", "full=1")).toBe(false);
  });

  it("read a job list page's filters from its address", () => {
    expect(filtersOf("in/germany")).toEqual({ country: "DE" });
    expect(filtersOf("remote")).toEqual({ workplace: "remote" });
    expect(filtersOf("remote-chef")).toEqual({ q: "chef", workplace: "remote" });
    expect(filtersOf("juggler/berlin")).toBeNull();
    expect(filtersOf("chef/nowhere-at-all")).toBeNull();
  });

  it("share files only where the answers are short, each under its own words", () => {
    const filesOf = (name: ReadyName) => questions[name].map((asked) => readyFile(name, asked));
    for (const name of ["companies", "places"] as const)
      expect(new Set(filesOf(name)).size).toBe(questions[name].length);
    expect(new Set(filesOf("board")).size).toBeLessThanOrEqual(READY_SIZES.board);
    expect(readyFile("board", "role=sales")).toMatch(/^board\/\d+\.json$/);
    // A company's jobs lie with its summary; a run from before 2026-12-22 has them in files of their own.
    expect(readyFile("board", "company=acme")).toBe(companyFile(companyShard("acme")));
    expect(readyFile("board", "company=acme", OLD_SIZES)).toMatch(/^company-jobs\/\d+\.json$/);
    // So do a city's, with the cities around it.
    expect(readyFile("board", cityJobs("Berlin, Germany"))).toBe(
      cityFile("berlin, germany", READY_SIZES.cities),
    );
    expect(readyFile("board", cityJobs("Berlin, Germany"), OLD_SIZES)).toMatch(
      /^board\/\d+\.json$/,
    );
  });

  it("are looked for only where one may exist", () => {
    // A company's jobs as its page opens, and nothing narrower.
    expect(maybeReady("board", "company=acme")).toBe(true);
    expect(maybeReady("board", "company=acme&role=sales")).toBe(false);
    expect(maybeReady("board", "company=acme&page=2")).toBe(false);
    expect(maybeReady("board", "level=mid%2Csenior")).toBe(false);
    expect(maybeReady("board", "level=mid&role=sales&workplace=remote")).toBe(false);
    // Three choices only as a job list page has them.
    expect(maybeReady("board", "country=CA&q=nurse&workplace=remote")).toBe(true);
    expect(maybeReady("board", "q=nurse&where=toronto%2C+canada&workplace=remote")).toBe(true);
    expect(maybeReady("board", "country=CA&level=senior&q=nurse")).toBe(false);
    expect(maybeReady("board", "page=2")).toBe(false);
    expect(maybeReady("companies", "page=2")).toBe(false);
    expect(maybeReady("companies", "q=acme&sort=new")).toBe(false);
  });

  it("stop counting after a day and a half, and 'last 24 hours' soon after the next run is due", () => {
    const hours = (n: number) => n * 60 * 60 * 1_000;
    expect(stillFresh(0, "role=sales", hours(71))).toBe(true);
    expect(stillFresh(0, "role=sales", hours(73))).toBe(false);
    expect(stillFresh(0, "posted=24h", hours(25))).toBe(true);
    expect(stillFresh(0, "posted=24h", hours(27))).toBe(false);
  });

  it("keep the search boxes' names whole on the way to the browser", () => {
    const keys = unpackKeys(NAMES.what);
    const labels = (typed: string) =>
      countedSuggestions(keys, typed, true).map(({ label }) => label);
    expect(labels("soft")).toEqual(["Software engineer"]);
    expect(labels("engineer")).toEqual(["Software engineer"]);
    expect(labels("engineers")).toEqual(["Software engineer"]);
    expect(labels("")).toEqual(["Software engineer", "C++ developer", "Acme"]);
    expect(labels("zzz")).toEqual([]);
  });
});
