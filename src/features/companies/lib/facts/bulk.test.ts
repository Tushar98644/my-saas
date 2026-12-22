import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { fill, firstPass, matchPdl, pdlFacts, readPdl, type PdlRow } from "./bulk";
import type { FactsRecord } from "./types";
import type { Ask } from "./wikidata";

const NOW = Date.UTC(2026, 11, 22);
const row = (more: Partial<PdlRow>): PdlRow => ({
  name: "redwood credit union",
  website: "redwoodcu.org",
  founded: 1950,
  size: "501-1000",
  industry: "banking",
  locality: "santa rosa",
  country: "united states",
  ...more,
});
const redwood = { slug: "redwood", name: "Redwood Credit Union", country: "US" };
const rowsOf = (...rows: PdlRow[]) => new Map([["redwoodcreditunion", rows]]);
const record = (more: Partial<FactsRecord> = {}): FactsRecord => ({
  at: 1,
  about: {},
  founders: [],
  sources: {},
  ...more,
});

describe("the company file", () => {
  it("keeps the rows with one of our names, across the file's pieces", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "bulk-"));
    const file = path.join(dir, "companies.json.gz");
    const lines = [
      row({}),
      row({ name: "someone else" }),
      row({ name: "Redwood Credit Union Inc" }),
    ];
    await writeFile(file, gzipSync(lines.map((line) => `${JSON.stringify(line)}\n`).join("")));
    const rows = await readPdl(file, [redwood]);
    expect([...rows].map(([name, found]) => [name, found.length])).toEqual([
      ["redwoodcreditunion", 2],
    ]);
    await rm(dir, { recursive: true });
  });

  it("takes a known website only with the name, and only one row", () => {
    const other = row({ website: "redwood.example" });
    expect(matchPdl(redwood, "redwoodcu.org", rowsOf(row({}), other))).toEqual(row({}));
    expect(matchPdl(redwood, "redwoodcu.org", rowsOf(row({}), row({})))).toBeNull();
    expect(matchPdl(redwood, "redwood.com", rowsOf(row({})))).toBeNull();
  });

  it("takes a name alone only when it is long, nobody else's and in the same country", () => {
    const match = (company: typeof redwood, ...rows: PdlRow[]) =>
      matchPdl(company, undefined, new Map([[rows[0]!.name.replace(/ /g, ""), rows]]));
    expect(match(redwood, row({}))).toEqual(row({}));
    expect(match(redwood, row({}), row({ country: "canada" }))).toBeNull();
    expect(match({ ...redwood, country: "CA" }, row({}))).toBeNull();
    expect(match(redwood, row({ website: "facebook.com/redwoodcu" }))).toBeNull();
    const alloy = { slug: "alloy", name: "Alloy", country: "US" };
    expect(match(alloy, row({ name: "alloy", website: "alloy.com" }))).toBeNull();
  });

  it("writes a place only when the city is known, in the country of its jobs", () => {
    expect(pdlFacts(redwood, row({}), NOW).about).toEqual({
      website: "https://redwoodcu.org",
      founded: 1950,
      hq: "Santa Rosa, United States",
      industry: "Banking",
      size: "501-1000",
    });
    const unsure = pdlFacts(
      redwood,
      row({ locality: "nowhere at all", founded: 2090, size: null }),
      NOW,
    );
    expect(Object.keys(unsure.about)).toEqual(["website", "industry"]);
    expect(pdlFacts({ ...redwood, country: "MX" }, row({}), NOW).about.hq).toBeUndefined();
  });
});

describe("which source wins", () => {
  const pdl = pdlFacts(redwood, row({}), NOW);

  it("keeps the company's own page, then Wikidata, then the file, in any order", () => {
    const own = record({
      about: { founded: 1949 },
      sources: { founded: "https://redwoodcu.org/" },
    });
    fill(own, pdl);
    fill(own, { item: "Q5", about: { founded: 1951, hq: "Napa, United States" } });
    fill(own, pdl);
    expect(own.about).toMatchObject({ founded: 1949, hq: "Napa, United States", size: "501-1000" });
    expect(own.sources).toMatchObject({ founded: "https://redwoodcu.org/", hq: "Q5" });
  });

  it("adds founders once, and never changes a role", () => {
    const own = record({ founders: [{ name: "Ada Lovelace", role: "Co-founder and CEO" }] });
    const profile = "https://x.com/ada";
    const founders = [
      { name: "Ada Lovelace", role: "Founder", profile },
      { name: "Grace Hopper", role: "Founder" },
    ];
    fill(own, { item: "Q5", about: {}, founders });
    expect(own.founders).toEqual([
      { name: "Ada Lovelace", role: "Co-founder and CEO", profile },
      { name: "Grace Hopper", role: "Founder" },
    ]);
    expect(own.sources).toEqual({ "founder:Grace Hopper": "Q5" });
  });
});

describe("the first pass", () => {
  it("fills every company, keeps it due, and goes on without Wikidata", async () => {
    const state = new Map([["redwood", record({ domain: "redwoodcu.org" })]]);
    const ask: Ask = async () => {
      throw new Error("down");
    };
    const pdl = rowsOf(row({}));
    pdl.set("northwindtraders", [row({ website: "northwindtraders.com" })]);
    await firstPass({
      companies: [
        redwood,
        { ...redwood, slug: "unsure" },
        { slug: "north", name: "Northwind Traders", country: "US" },
        { slug: "none", name: "None Such Company" },
      ],
      state,
      ask,
      pdl,
      now: NOW,
    });
    expect(state.get("redwood")).toMatchObject({
      at: 1,
      about: {
        founded: 1950,
        summary:
          "Redwood Credit Union was founded in 1950 and is based in Santa Rosa, United States.",
      },
    });
    expect(state.get("north")).toMatchObject({
      at: 0,
      domain: "northwindtraders.com",
      about: { website: "https://northwindtraders.com", founded: 1950 },
    });
    // Its address doesn't read like the name: a hint, and nothing shown.
    expect(state.get("unsure")).toEqual(record({ at: 0, hint: "redwoodcu.org" }));
    expect(state.has("none")).toBe(false);
  });
});
