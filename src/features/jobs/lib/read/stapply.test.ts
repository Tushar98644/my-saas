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
    const zoneless = row({ posted_at: "2026-12-01T08:00:00", is_remote: true });
    expect(stapplyJob("teamtailor", zoneless, "Acme", "acme")).toMatchObject({
      postedAt: Date.parse("2026-12-01T08:00:00Z"),
      remote: true,
    });
  });

  it("reads Personio's offices, and its kind of job and hours in the employer's language", () => {
    const job = (employment_type: string, schedule: string) =>
      stapplyJob(
        "personio",
        row({
          ats_id: "2846271",
          location: "Media Markt, Solingen,Berlin",
          raw: JSON.stringify({ employment_type, schedule }),
        }),
        "Acme",
        "acme",
      );
    expect(job("Ausbildung/Trainee", "Vollzeit")).toMatchObject({
      location: "Media Markt, Solingen · Berlin",
      // An apprenticeship or a trainee post, which is not an internship.
      employmentType: "full_time",
      seniority: null,
      url: "https://acme.jobs.personio.de/job/2846271?language=en",
    });
    expect(
      [
        ["Festanstellung", "Voll- oder Teilzeit"],
        ["Permanent employee", "Full-time"],
        ["Werkstudierende", "Teilzeit"],
        ["Befristet", "Vollzeit"],
        ["Freelancing", "Vollzeit"],
      ].map(([kind, hours]) => job(kind!, hours!)?.employmentType),
    ).toEqual(["full_or_part", "full_time", "part_time", "temporary", "contract"]);
  });

  it("reads Workable's places and level, and JazzHR's as its own page does, with the post", () => {
    const workable = row({
      ats_id: "EA1240B875",
      commitment: "Contract",
      locations: JSON.stringify([{ city: "Pune", region: "MH", country_iso: "IN" }]),
      raw: JSON.stringify({ experience: "Entry level" }),
    });
    expect(stapplyJob("workable", workable, "Acme", "acme")).toMatchObject({
      location: "Pune, MH, India",
      employmentType: "contract",
      seniority: "junior",
    });
    const jazzhr = row({
      ats_id: "VkMgZv3GI7",
      title: "3K/Pre-K lead - East, don't wait",
      employment_type: "FULL_TIME",
      description: "**Teach** the youngest.",
    });
    expect(stapplyJob("jazzhr", jazzhr, "Acmeco", "acmeco")).toMatchObject({
      company: "Acme",
      url: "https://acmeco.applytojob.com/apply/VkMgZv3GI7/3KPreK-Lead-East-Dont-Wait",
      employmentType: "full_time",
      postedAt: null,
      text: "Teach the youngest.",
    });
  });

  it("reads softgarden's address as a town in Germany, and Jobvite's hybrid jobs and run-on titles", () => {
    const softgarden = (location: string) =>
      stapplyJob("softgarden", row({ location, commitment: "PART_TIME" }), "Acme", "acme");
    expect(
      softgarden("Hannoversche Straße 10, 26384 Wilhelmshaven, Niedersachsen, DE; Schleife, DE"),
    ).toMatchObject({
      location: "Wilhelmshaven, Niedersachsen, Germany · Schleife, Germany",
      employmentType: "part_time",
    });
    expect(softgarden("DE")!.location).toBe("Germany");
    const jobvite = (title: string, location: string) =>
      stapplyJob("jobvite", row({ title, location, is_remote: true }), "Acme", "acme");
    expect(jobvite("Clerk", "Hybrid Remote , Fremont,\n California")).toMatchObject({
      location: "Hybrid · Fremont, California",
      remote: false,
    });
    expect(jobvite("Technical Advisor Remote,\n Spain", "Remote,\n Spain")).toMatchObject({
      title: "Technical Advisor",
      location: "Remote · Spain",
      remote: true,
    });
    expect(jobvite("Clerk", "Remote , 3 Locations")!.location).toBe("Remote");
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
  it("reads the asked boards' open jobs, old ones too, under our own name for the company", async () => {
    const jobs = await readStapply(
      "ashby",
      ACME,
      0,
      NOW,
      files([
        row({ location: "München" }),
        row({ ats_id: "old", posted_at: "2026-09-01T08:00:00+00:00" }),
        row({ ats_id: "stale", posted_at: null, is_stale: true }),
        row({ ats_id: "kept", fetched_at: "2026-12-10T08:00:00+00:00" }),
        row({ ats_id: "other", url: `https://jobs.ashbyhq.com/other/${ID}` }),
      ]),
    );
    expect([...jobs!.keys()]).toEqual(["acme"]);
    expect(jobs!.get("acme")).toMatchObject([
      { externalId: ID, company: "Acme Inc", location: "München · Germany" },
      { externalId: "old" },
    ]);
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
    expect([...jobs!.keys()]).toEqual(["acme-1"]);
    expect(jobs!.get("acme-1")?.[0]?.url).toBe("https://apply.workable.com/acme-1/j/D7C890D403/");
  });

  it("gives nothing when the file is gone, breaks or lost half its jobs", async () => {
    const read = (held: number, more?: Partial<StapplyFiles>) =>
      readStapply("ashby", ACME, held, NOW, files([row()], more));
    expect((await read(2))?.size).toBe(1);
    expect(await read(3)).toBeNull();
    expect(await read(0, { manifest: async () => null })).toBeNull();
    const cut = async function* () {
      yield* [];
      throw new Error("fetch failed 404");
    };
    expect(await read(0, { rows: cut })).toBeNull();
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

  it("reads live when the file can't be used, but Personio waits: a feed turned off would close its jobs", async () => {
    const seed = { token: "acme", company: "Acme" };
    const seeds = [
      { ...seed, ats: "ashby" as const },
      { ...seed, ats: "personio" as const },
    ];
    const gone = files([], { manifest: async () => null });
    const read = stapplyReads(seeds, async () => 1, NOW, gone);
    expect(await read("ashby", "acme")).toBeNull();
    await expect(read("personio", "acme")).rejects.toMatchObject({ reason: "unreachable" });
  });

  it("never asks Jobvite for a board by the file's name for it: one the file lacks waits", async () => {
    const seeds = [{ ats: "jobvite" as const, token: "acme", company: "Acme" }];
    const manifest = async () => ({ ...MANIFEST, by_ats: { jobvite: { rows: 1 } } });
    const read = stapplyReads(seeds, async () => 0, NOW, files([], { manifest }));
    await expect(read("jobvite", "acme")).rejects.toMatchObject({ reason: "unreachable" });
  });

  it("takes a Workable board's old posts too, but asks the board itself when a tenth of its jobs is gone", async () => {
    const seeds = [{ ats: "workable" as const, token: "acme-1", company: "Acme" }];
    const rows = ["D7C890D403", "D7C890D404"].map((id) =>
      row({ url: `https://apply.workable.com/j/${id}`, ats_id: id, posted_at: "2025-01-05" }),
    );
    const read = () => stapplyReads(seeds, async () => 2, NOW, files(rows));
    expect(await read()("workable", "acme-1", 2)).toHaveLength(2);
    expect(await read()("workable", "acme-1", 3)).toBeNull();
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
