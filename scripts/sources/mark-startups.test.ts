import { describe, expect, it } from "vitest";
import type { PdlRow } from "@/features/companies/lib/facts/bulk";
import { backedWhy, backingOf, companyOf, ycBacking, type Employer } from "./mark-startups";

const employer = (over: Partial<Employer> = {}): Employer => ({
  ats: "ashby",
  token: "squint.ai",
  company: "Squint, Inc.",
  jobs: 12,
  builders: 5,
  carers: 0,
  countries: ["US"],
  ...over,
});
const row = (over: Partial<PdlRow> = {}): PdlRow => ({
  name: "squint",
  website: "squint.ai",
  founded: 2021,
  size: "11-50",
  industry: "computer software",
  locality: null,
  country: "united states",
  ...over,
});
const raised = { name: "Squint", stage: { is: "Series B", year: 2025 } };

describe("companyOf", () => {
  it("finds the company by its name, country and website", () => {
    const namesake = row({ website: "squint-optics.com", founded: 1980 });
    expect(companyOf(employer(), [namesake, row()])).toEqual(row());
  });

  it("answers nothing when two companies fit", () => {
    const token = employer({ token: "squint" });
    expect(companyOf(token, [row(), row({ website: "squint.com" })])).toBeNull();
    expect(companyOf(token, [row({ country: "germany" })])).toBeNull();
    expect(companyOf({ ...token, jobs: 80 }, [row()])).toBeNull();
  });
});

const filing = { name: "", unstaged: { first: 2025, last: 2025, filed: true } };

describe("backedWhy", () => {
  it("says what the proof is, whatever the company's size or age", () => {
    const grown = row({ founded: 2009, size: "10001+" });
    expect(backedWhy(employer({ jobs: 800 }), grown, raised)).toBe("Raised Series B 2025");
    expect(backedWhy(employer(), row(), { name: "", stage: { is: "Growth", year: 2025 } })).toBe(
      "Raised growth funding 2025",
    );
    expect(backedWhy(employer(), row(), filing)).toBe("Raised private funding 2025");
    expect(backedWhy(employer(), row(), { name: "", portfolio: true })).toBe(
      "Backed by a venture investor",
    );
  });

  it("doesn't trust an early round long after a company's first money", () => {
    const late = { ...raised, unstaged: { first: 2017, last: 2018, filed: true } };
    expect(backedWhy(employer(), row(), late)).toBe("Raised private funding 2018");
    expect(backedWhy(employer(), row({ founded: 1998 }), raised)).toBeNull();
    expect(backedWhy(employer(), null, raised)).toBeNull();
  });

  it.each([
    ["without backing", {}, {}, undefined],
    ["a staffing firm", { company: "Squint Staffing" }, {}, raised],
    ["bought by another", { company: "Squint (An Autodesk Company)" }, {}, raised],
    ["a charity", {}, { industry: "nonprofit organization management" }, raised],
    ["a clinic", { builders: 1 }, { industry: "hospital & health care" }, raised],
    ["a tutor service", { builders: 1, carers: 6 }, {}, raised],
    ["a property fund that filed with the SEC", {}, { industry: "real estate" }, filing],
    ["an old firm that filed with the SEC", {}, { founded: 1985 }, filing],
  ])("leaves out one %s", (_, employs, company, backing) => {
    expect(backedWhy(employer(employs), row(company), backing)).toBeNull();
  });
});

describe("backingOf", () => {
  it("adds up a company's rounds by website: the furthest stage, and the rounds without one", () => {
    const csv = [
      "company_slug,company_name,domain,announced_on,stage,basis",
      'squint,"Squint, Inc.",squint.ai,2025-03-01,Series B,press',
      "squint,Squint,squint.ai,2022-01-01,Seed,press",
      "squint,Squint,squint.ai,2026-01-01,,sec_filing",
      "nosite,No Site,,2022-01-01,Seed,press",
    ].join("\n");
    const unstaged = { first: 2026, last: 2026, filed: true };
    expect([...backingOf(csv)]).toEqual([
      ["squint.ai", { ...raised, name: "Squint, Inc.", unstaged }],
    ]);
  });
});

describe("ycBacking", () => {
  it("reads the batch, and leaves out a charity and a company that closed or was bought", () => {
    const yc = { name: "Squint", website: null, batch: "Winter 2022", status: "Active" };
    expect(backedWhy(employer(), row(), ycBacking(yc)!)).toBe("Y Combinator W22");
    expect(ycBacking({ ...yc, status: "Acquired" })).toBeNull();
    expect(ycBacking({ ...yc, nonprofit: true })).toBeNull();
  });
});
