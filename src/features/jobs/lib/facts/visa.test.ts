import { describe, expect, it } from "vitest";
import { offersSponsorship, refusesSponsorship } from "@/features/eligibility/lib/cues";
import { checkEligibility } from "@/features/eligibility/lib/check";
import { postFacts } from "@/features/eligibility/lib/facts";
import { emptyWorkProfile } from "@/features/eligibility/lib/profile";
import {
  companyKey,
  sponsorRegions,
  sponsorsJob,
  VISA_MARK,
  visaLines,
  visaMark,
  withVisaWords,
} from "./visa";
import { h1bApprovals, ukSkilledWorkers, visaCheckedAt, visaRows } from "./visa-registers";

const NOW = Date.UTC(2026, 10, 9);

describe("visa facts", () => {
  it("folds company names without guessing", () => {
    expect(companyKey("Monzo Bank Ltd.")).toBe("monzo bank");
    expect(companyKey("STRIPE, INC.")).toBe("stripe");
    expect(companyKey("Databricks UK Limited")).toBe("databricks");
    expect(companyKey("AT&T Services, Inc.")).toBe("at and t services");
    expect(companyKey("Chime Software Limited")).not.toBe(companyKey("Chime"));
  });

  it("states facts, never a promise, and drops old petitions", () => {
    expect(visaLines({ ukSponsor: true, h1bYear: 2025 }, NOW)).toEqual([
      "Listed as a UK visa sponsor",
      "H-1B visa petitions approved in fiscal 2025 (USCIS)",
    ]);
    expect(visaLines({ ukSponsor: false, h1bYear: 2019 }, NOW)).toEqual([]);
    expect(visaLines(null, NOW)).toEqual([]);
    expect([...visaLines({ ukSponsor: true, h1bYear: 2026 }, NOW)].join(" ")).not.toMatch(
      /will sponsor|sponsors you/i,
    );
    expect(sponsorRegions({ ukSponsor: true, h1bYear: 2025 }, NOW)).toEqual(["uk", "us"]);
  });

  it("turns a blocked work-rights line into one to ask about for a listed sponsor", () => {
    const profile = {
      ...emptyWorkProfile(),
      country: "IE",
      rights: { us: null, uk: "sponsorship" as const, eu: "authorized" as const, ca: null },
    };
    const post = {
      location: "London, United Kingdom",
      text: "You must have the right to work in the UK.",
    };
    const plain = checkEligibility(post, profile, { now: NOW });
    expect(plain.some((finding) => finding.verdict === "blocked")).toBe(true);
    const listed = checkEligibility(post, profile, { now: NOW, sponsorRegions: ["uk"] });
    expect(listed.some((finding) => finding.verdict === "blocked")).toBe(false);
    expect(listed.map((finding) => finding.note).join(" ")).toContain(
      "listed as a UK visa sponsor",
    );
    const refuses = checkEligibility(
      { ...post, text: "We are unable to sponsor visas for this role." },
      profile,
      { now: NOW, sponsorRegions: ["uk"] },
    );
    expect(refuses.some((finding) => finding.verdict === "blocked")).toBe(true);
  });
});

describe("a job under the visa filter", () => {
  const both = { ukSponsor: true, h1bYear: 2025 };
  const job = {
    title: "Software Engineer",
    occupation: "15-1252.00",
    places: "US",
    internship: false,
    facts: "",
  };
  const { none, degree, offers, refuses } = VISA_MARK;

  it("marks work that can get the visa", () => {
    expect(visaMark(job)).toBe(degree);
    expect(visaMark({ ...job, occupation: "53-3032.00" })).toBe(none);
    expect(visaMark({ ...job, occupation: null })).toBe(none);
    expect(visaMark({ ...job, internship: true })).toBe(none);
    const accountant = { ...job, occupation: "13-2011.00" };
    expect(visaMark({ ...accountant, title: "Senior Accountant" })).toBe(degree);
    expect(visaMark({ ...accountant, title: "Accounts Receivable Representative" })).toBe(none);
    const nurse = { ...job, title: "Registered Nurse", occupation: "29-1141.00" };
    expect([visaMark(nurse), visaMark({ ...nurse, places: "GB" })]).toEqual([none, degree]);
  });

  const marked = (text: string, title = job.title, occupation: string | null = job.occupation) =>
    visaMark({
      ...job,
      title,
      occupation,
      facts: withVisaWords(postFacts({ location: "Berlin", text }), { title, occupation, text }),
    });

  it("goes by the post when it speaks of sponsorship", () => {
    expect(marked("Visa sponsorship available.")).toBe(offers);
    expect(marked("We are unable to sponsor visas for this role.")).toBe(refuses);
    expect(marked("You must be a US citizen.")).toBe(refuses);
    expect(marked("You must have the right to work in Germany.")).toBe(degree);
  });

  it.each([
    "Clearance Required: Must have TS/SCI with Polygraph.",
    "This position is not eligible for visa support.",
    "We do not provide visa support.",
    "You can work in the US without the need for current or future company sponsorship.",
    "We are not accepting candidates who require sponsorship.",
    "Is Sponsorship Available?\nNo",
    "Requirements\nUS Citizen\nFive years of Java",
    "US citizenship is mandatory for this role due to customer requirements.",
    "Boston will not offer sponsorship or take over sponsorship of an employment visa.",
    "You need work authorization that does not now or in the\nfuture require sponsorship of a visa.",
    "Applicants that require an employment visa sponsorship will not be considered.",
    "H-1B and STEM OPT candidates cannot be supported at this time.",
  ])("is refused by a post that says: %s", (text) => {
    expect(marked(text)).toBe(refuses);
  });

  it("reads the whole post, not only its rules", () => {
    const long = "We build payment tools for shops. ".repeat(200);
    expect(marked(`${long}Visa sponsorship is available. ${long}`)).toBe(offers);
    expect(marked(`${long}We cannot offer visa sponsorship. ${long}`)).toBe(refuses);
  });

  it("reads a clearance in the title", () => {
    expect(marked("Five years of Java.", "Software Engineer - Cleared")).toBe(refuses);
    expect(marked("Five years of Java.", "Systems Engineer (FS Poly)")).toBe(refuses);
    expect(marked("We help clients with customs clearance.")).toBe(degree);
  });

  it.each([
    "We sponsor visas.",
    "- Visa sponsorship available if needed",
    "We provide visa sponsorship and relocation support.",
    "H1B Sponsorship available for qualified clinicians",
    "- Visa sponsorship and relocation to London.",
    "- Relocation support, including visa sponsorship and allowance",
  ])("is offered by a post that says: %s", (text) => {
    expect(marked(text)).toBe(offers);
    expect(marked(text, "Head Chef", null)).toBe(offers);
  });

  it.each([
    "We will sponsor licensure in one or more of our operating states.",
    "Will sponsor productivity improvement plans with those suppliers.",
    "We can offer sponsorship inventory to brands.",
    "Provide visa support to our international students.",
  ])("is not offered by a post that says: %s", (text) => {
    expect(marked(text)).toBe(degree);
    expect(marked(text, "Head Chef", null)).toBe(none);
  });

  it("counts a register for its own country", () => {
    expect(sponsorsJob(both, degree, "US", NOW)).toBe(true);
    expect(sponsorsJob(both, degree, "IN", NOW)).toBe(false);
    expect(sponsorsJob({ ukSponsor: true, h1bYear: null }, degree, "US", NOW)).toBe(false);
    expect(sponsorsJob(both, none, "US", NOW)).toBe(false);
    expect(sponsorsJob(both, refuses, "US", NOW)).toBe(false);
    expect(sponsorsJob(null, offers, "DE", NOW)).toBe(true);
  });
});

describe("what a post says of sponsorship", () => {
  it.each([
    ["We offer visa sponsorship for this role.", true, false],
    ["We provide visa support and relocation.", true, false],
    ["We are unable to provide visa support for this role.", false, false],
    ["Is sponsorship available? No", false, true],
    ["You must work here without the need for company sponsorship.", false, true],
    ["Manage sponsorship inventory and offer sponsorship packages.", false, false],
  ])("%s", (line, offers, refuses) => {
    expect([offersSponsorship(line), refusesSponsorship(line)]).toEqual([offers, refuses]);
  });
});

describe("visa registers", () => {
  const UK = [
    "Organisation Name,Town/City,County,Type & Rating,Route",
    "Stripe Payments UK Ltd,London,,Worker (A rating),Skilled Worker",
    '"Acme, Ltd",Leeds,,Worker (A rating),Skilled Worker',
    "Chime Software Limited,Kings Langley,,Worker (A rating),Skilled Worker",
    "Tide Platform Ltd,London,,Temporary Worker (A rating),Creative Worker",
  ].join("\r\n");
  const H1B = [
    '"Fiscal Year",Employer,"Initial Approval","Initial Denial","Continuing Approval","Continuing Denial",NAICS,"Tax ID",State,City,ZIP',
    '2023,"STRIPE INC",10,0,"1,054",0,52,1234,CA,"S SAN FRAN",94080',
    "2023,TIDE INC,0,3,0,0,52,1,NY,NEW YORK,10001",
  ].join("\n");

  it("reads the files as published", () => {
    const uk = ukSkilledWorkers(UK);
    expect([...uk.keys()]).toEqual([
      "Stripe Payments UK Ltd",
      "Acme, Ltd",
      "Chime Software Limited",
    ]);
    expect(uk.get("Acme, Ltd")).toEqual({ places: ["leeds"] });
    const us = h1bApprovals(H1B);
    expect(us.year).toBe(2023);
    expect(us.approvals.get("STRIPE INC")).toEqual({ places: ["CA"], count: 1_064 });
    expect(us.approvals.has("TIDE INC")).toBe(false);
  });

  it("adds our employers by their own name, only where they hire", () => {
    const hiring = (uk: string[], us: string[]) => ({ uk: new Set(uk), us: new Set(us) });
    const rows = visaRows(
      {},
      ukSkilledWorkers(UK),
      [h1bApprovals(`${H1B}\n2023,HARBOR HEALTH LLC,2,0,0,0,62,1,TX,AUSTIN,78701`)],
      new Map([
        ["chime software", hiring(["kings langley"], [])],
        // Two approvals are too few, and a short name waits for a hand check.
        ["harbor health", hiring([], ["TX"])],
        ["stripe", hiring(["london"], ["CA"])],
      ]),
      NOW,
    );
    expect(rows.map((row) => [row.companyKey, row.ukName, row.h1bYear])).toEqual([
      ["chime software", "Chime Software Limited", null],
    ]);
    const elsewhere = new Map([["chime software", hiring(["leeds"], [])]]);
    expect(visaRows({}, ukSkilledWorkers(UK), [], elsewhere, NOW)).toEqual([]);
  });

  // As the daily run asks (read/ingest.ts): a table it can't read must not start a refresh.
  it("is due while the table can't be read, or holds only the names checked by hand", async () => {
    const holding = (rows: unknown[]) => ({ select: () => ({ from: async () => rows }) }) as never;
    const broken = {
      select: () => {
        throw new Error("no table");
      },
    };
    expect(await visaCheckedAt(broken as never)).toBeNull();
    expect(await visaCheckedAt(holding([{ at: null, companies: 0 }]))).toBeNull();
    expect(await visaCheckedAt(holding([{ at: NOW, companies: 40 }]))).toBeNull();
    expect(await visaCheckedAt(holding([{ at: NOW, companies: 5_000 }]))).toBe(NOW);
  });

  it("goes by the hand-checked names first, so a lookalike never counts", () => {
    const rows = visaRows(
      {
        Stripe: { uk: ["Stripe Payments UK Ltd"], us: ["STRIPE INC"] },
        Chime: { us: ["CHIME FINANCIAL INC"] },
        Tide: { uk: ["Tide Platform Ltd"] },
      },
      ukSkilledWorkers(UK),
      [h1bApprovals(H1B)],
      new Map(),
      NOW,
    );
    expect(rows).toEqual([
      {
        companyKey: "stripe",
        ukName: "Stripe Payments UK Ltd",
        h1bYear: 2023,
        h1bApprovals: 1_064,
        usName: "STRIPE INC",
        checkedAt: NOW,
      },
    ]);
  });
});
