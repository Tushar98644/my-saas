import { describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/time";
import {
  readStapply,
  snapshotUsable,
  stapplyBoards,
  stapplyJob,
  stapplyReads,
  type StapplyFiles,
  type StapplyRow,
} from "./stapply";

const NOW = Date.parse("2026-12-22T06:00:00Z");
const MANIFEST = {
  generated_at: "2026-12-21T14:30:02.081861+00:00",
  by_ats: { ashby: { rows: 4 }, workable: { rows: 2 } },
};
const ID = "1fae42c0-71ac-4e31-a04d-b47fb0748db2";

const row = (more: Partial<StapplyRow> = {}): StapplyRow => ({
  url: `https://jobs.ashbyhq.com/acme/${ID}`,
  company: "Acme",
  title: "Backend Engineer ",
  ats_id: ID,
  country_iso: "DE",
  posted_at: "2026-12-01T08:00:00+00:00",
  fetched_at: "2026-12-21T13:20:45+00:00",
  is_stale: false,
  ...more,
});

function files(rows: StapplyRow[], more: Partial<StapplyFiles> = {}): StapplyFiles {
  const tables: Record<string, unknown[]> = {
    "companies.parquet": [
      { ats: "workable", name: "Acme", slug: "acme-1" },
      { ats: "workable", name: "Twin", slug: "twin" },
      { ats: "workable", name: "Twin", slug: "twin-2" },
    ],
  };
  return {
    manifest: async () => MANIFEST,
    async *rows<T>(path: string, _: readonly string[], wants: (row: T) => boolean = () => true) {
      yield ((tables[path] ?? rows) as T[]).filter(wants);
    },
    ...more,
  };
}

const ACME = new Map([["acme", "Acme Inc"]]);

describe("stapplyJob", () => {
  it("makes the job our Ashby parser makes: every place, hybrid, and the pay summed over its tiers", () => {
    const pay = { kind: "base_salary", currency: "EUR", period: "YEAR" };
    const job = stapplyJob(
      "ashby",
      row({
        workplace_type: "hybrid",
        employment_type: "FULL_TIME",
        locations: JSON.stringify([{ label: "Munich" }, { label: "Berlin" }]),
        compensation_components: JSON.stringify([
          { kind: "equity", currency: null },
          { ...pay, minimum: 70_000, maximum: 90_000 },
          { ...pay, minimum: 80_000, maximum: 110_000 },
        ]),
        description:
          "## **About us**\n\nWe build [tools](https://acme.test).\n\n* Ship\\!\n* Mail <a@acme.test>",
      }),
      "Acme Inc",
      "acme",
    );
    expect(job).toEqual({
      externalId: ID,
      company: "Acme Inc",
      title: "Backend Engineer",
      location: "Hybrid · Munich · Berlin",
      remote: false,
      employmentType: "full_time",
      postedAt: Date.parse("2026-12-01T08:00:00Z"),
      validThrough: null,
      url: `https://jobs.ashbyhq.com/acme/${ID}`,
      text: "About us\n\nWe build tools.\n\n- Ship!\n- Mail a@acme.test",
      pay: { min: 70_000, max: 110_000, currency: "EUR", period: "year" },
    });
  });

  it("adds Lever's closing section and reads a time without a zone as UTC", () => {
    const lever = stapplyJob(
      "lever",
      row({
        description: "The job.",
        location: "Austin",
        raw: JSON.stringify({ additionalPlain: "Apply now." }),
      }),
      "Acme",
      "acme",
    );
    expect(lever).toMatchObject({ location: "Austin", text: "The job.\n\nApply now." });
    // A long `raw` arrives cut short.
    const cut = row({ description: "The job.", raw: '{"additionalPlain": "Apply n' });
    expect(stapplyJob("lever", cut, "Acme", "acme")?.text).toBe("The job.");
    const gem = stapplyJob("gem", row({ posted_at: "2026-12-01T08:00:00" }), "Acme", "acme");
    expect(gem?.postedAt).toBe(Date.parse("2026-12-01T08:00:00Z"));
  });
});

describe("snapshotUsable", () => {
  it("takes a file up to 3 days old, by the system's own day when Stapply kept an old one", () => {
    expect(snapshotUsable(MANIFEST, "ashby", NOW)).toBe(true);
    expect(snapshotUsable(MANIFEST, "ashby", NOW + 3 * DAY_MS)).toBe(false);
    const stale = { ...MANIFEST, stale_sources: { ashby: "2026-12-17" } };
    expect(snapshotUsable(stale, "ashby", NOW)).toBe(false);
    expect(snapshotUsable(MANIFEST, "gem", NOW)).toBe(false);
    expect(snapshotUsable(null, "ashby", NOW)).toBe(false);
  });
});

describe("readStapply", () => {
  it("reads the asked boards' recent jobs under our own name for the company", async () => {
    const jobs = await readStapply(
      "ashby",
      ACME,
      0,
      NOW,
      files([
        row(),
        row({ ats_id: "old", posted_at: "2026-09-01T08:00:00+00:00" }),
        row({ ats_id: "stale", posted_at: null, is_stale: true }),
        row({ ats_id: "kept", fetched_at: "2026-12-10T08:00:00+00:00" }),
        row({ ats_id: "other", url: `https://jobs.ashbyhq.com/other/${ID}` }),
      ]),
    );
    expect([...jobs.keys()]).toEqual(["acme"]);
    expect(jobs.get("acme")).toMatchObject([{ externalId: ID, company: "Acme Inc" }]);
  });

  it("finds a Workable board by its company's name, never by one two boards share", async () => {
    const posting = { url: "https://apply.workable.com/j/D7C890D403", ats_id: "D7C890D403" };
    const jobs = await readStapply(
      "workable",
      new Map([
        ["acme-1", "Acme"],
        ["twin", "Twin"],
      ]),
      0,
      NOW,
      files([row(posting), row({ ...posting, company: "Twin" })]),
    );
    expect([...jobs.keys()]).toEqual(["acme-1"]);
    expect(jobs.get("acme-1")?.[0]?.url).toBe("https://apply.workable.com/acme-1/j/D7C890D403/");
  });

  it("gives nothing, so every board is read live, when the file is gone, breaks or lost half its jobs", async () => {
    const read = (held: number, more?: Partial<StapplyFiles>) =>
      readStapply("ashby", ACME, held, NOW, files([row()], more));
    expect((await read(2)).size).toBe(1);
    expect((await read(3)).size).toBe(0);
    expect((await read(0, { manifest: async () => null })).size).toBe(0);
    const cut = async function* () {
      yield* [];
      throw new Error("fetch failed 404");
    };
    expect((await read(0, { rows: cut })).size).toBe(0);
  });
});

describe("stapplyReads", () => {
  it("opens a system's file once, and leaves boards off the list or without jobs to the live read", async () => {
    let opened = 0;
    const manifest = async () => {
      opened += 1;
      return MANIFEST;
    };
    const seeds = ["acme", "empty"].map((token) => ({
      ats: "ashby" as const,
      token,
      company: token,
    }));
    const read = stapplyReads(seeds, async () => 1, NOW, files([row()], { manifest }));
    expect(await read("ashby", "acme")).toHaveLength(1);
    expect(await read("ashby", "empty")).toBeNull();
    expect(await read("ashby", "seeded-elsewhere")).toBeNull();
    expect(await read("workday", "acme")).toBeNull();
    expect(opened).toBe(1);
  });
});

describe("stapplyBoards", () => {
  it("counts a board's open jobs, recent ones, builder roles and countries", async () => {
    const boards = await stapplyBoards(
      "ashby",
      NOW,
      files([
        row(),
        row({ title: "Account Executive", posted_at: "2026-01-05T08:00:00+00:00" }),
        row({ title: "Nurse", country_iso: null, posted_at: null }),
      ]),
    );
    expect(boards).toEqual([
      {
        ats: "ashby",
        token: "acme",
        name: "Acme",
        jobs: 3,
        fresh: 2,
        builders: 1,
        places: { DE: 2 },
      },
    ]);
  });

  it("leaves out a board that repeats one advert, and a row without a title", async () => {
    const same = Array.from({ length: 30 }, () => row({ title: "Sales Representative" }));
    const untitled = row({ title: "", url: `https://jobs.ashbyhq.com/other/${ID}` });
    expect(await stapplyBoards("ashby", NOW, files([...same, untitled]))).toEqual([]);
  });
});
