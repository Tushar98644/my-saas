import { describe, expect, it } from "vitest";
import { LIST_COUNTRIES } from "./countries";
import {
  chooseLists,
  inSentence,
  JOBS_FOR_A_LIST,
  listTitle,
  type CountOf,
  type ListCounts,
} from "./lists";
import { KIND_SUBJECTS, LIST_SUBJECT_SLUGS, ROLE_SUBJECTS } from "./subjects";

const none: ListCounts = { total: 0, countries: [], cities: [] };
const BERLIN = 2950159;
// Nurses in Canada and Berlin, a few of them remote, and nothing else.
const nurses: CountOf = async (params) => {
  if (params.q !== "registered nurse") return none;
  if (params.workplace === "remote")
    return { total: 30, countries: [{ code: "CA", n: 25 }], cities: [{ city: BERLIN, n: 25 }] };
  return {
    total: 900,
    countries: [
      { code: "CA", n: 600 },
      { code: "DE", n: 10 },
      { code: "KZ", n: 300 },
    ],
    cities: [{ city: BERLIN, n: 40 }],
  };
};

describe("job list subjects", () => {
  it("has one address for each, none of them read as another's", () => {
    expect(new Set(LIST_SUBJECT_SLUGS).size).toBe(LIST_SUBJECT_SLUGS.length);
    for (const slug of LIST_SUBJECT_SLUGS) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(new Set(LIST_COUNTRIES.map(({ slug }) => slug)).size).toBe(LIST_COUNTRIES.length);
  });

  it("keeps names as people write them inside a sentence", () => {
    expect(inSentence("Registered nurse")).toBe("registered nurse");
    for (const name of ["iOS engineer", "HR manager", "DevOps engineer", "Android engineer"])
      expect(inSentence(name)).toBe(name);
  });
});

describe("which job lists have a page", () => {
  it("takes places with enough jobs, in countries on the list", async () => {
    const lists = await chooseLists(nurses);
    expect(lists.map(({ path }) => path).sort()).toEqual([
      "registered-nurse",
      "registered-nurse/berlin",
      "registered-nurse/canada",
      "remote-registered-nurse",
      "remote-registered-nurse/canada",
    ]);
    expect(lists.map(listTitle)).toContain("Remote registered nurse jobs in Canada");
    expect(lists.map(listTitle)).toContain("Registered nurse jobs in Berlin, Germany");
  });

  it("gives each page the board's own filters", async () => {
    const lists = await chooseLists(nurses);
    const of = (path: string) => lists.find((list) => list.path === path)?.params;
    expect(of("remote-registered-nurse/canada")).toEqual({
      q: "registered nurse",
      workplace: "remote",
      country: "CA",
    });
    expect(of("registered-nurse/berlin")).toEqual({
      q: "registered nurse",
      where: "berlin, germany",
    });
  });

  it("keeps a page that lost some jobs, and drops one that lost nearly all", async () => {
    const few =
      (n: number): CountOf =>
      async (params) =>
        params.q === "chef" && !params.workplace
          ? { total: 100, countries: [{ code: "GB", n }], cities: [] }
          : none;
    const had = new Set(["chef/united-kingdom"]);
    const paths = async (n: number, before?: Set<string>) =>
      (await chooseLists(few(n), { had: before })).map(({ path }) => path);
    expect(await paths(JOBS_FOR_A_LIST - 1)).toEqual(["chef"]);
    expect(await paths(JOBS_FOR_A_LIST - 1, had)).toContain("chef/united-kingdom");
    expect(await paths(3, had)).toEqual(["chef"]);
  });

  it("leaves out the least useful ones when there are too many", async () => {
    const two: CountOf = async (params) =>
      params.q === "chef" && !params.workplace
        ? {
            total: 400,
            countries: [
              { code: "IN", n: 300 },
              { code: "US", n: 100 },
            ],
            cities: [],
          }
        : none;
    expect((await chooseLists(two, { max: 2 })).map(({ path }) => path)).toEqual([
      "chef",
      "chef/united-states",
    ]);
  });

  it("asks about every kind of job once", async () => {
    const asked: string[] = [];
    await chooseLists(async (params) => {
      asked.push(JSON.stringify(params));
      return none;
    });
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked.length).toBe(KIND_SUBJECTS.length + ROLE_SUBJECTS.length * 2);
  });
});
