import { describe, expect, it } from "vitest";
import { parseJobtech } from "./jobtech";
import { FeedShapeError } from "./shared";

// Shaped like one JobTech JobSearch hit (trimmed); the snapshot is a bare array of the same ads.
const AD = {
  id: "31871737",
  headline: "Speciallärare till Djupadalsskolan",
  webpage_url: "https://arbetsformedlingen.se/platsbanken/annonser/31871737",
  application_deadline: "2027-02-05T23:59:59",
  publication_date: "2026-12-18T11:38:58",
  removed: false,
  description: { text: "Jönköpings kommun är en stor arbetsgivare.", text_formatted: "<p>x</p>" },
  employer: { name: "Jönköpings kommun", workplace: "Djupadalsskolan", email: "hr@example.se" },
  working_hours_type: { label: "Heltid" },
  employment_type: { label: "Vanlig anställning" },
  workplace_model: { label: null },
  occupation_group: { legacy_ams_taxonomy_id: "2351" },
  workplace_address: { municipality: "Jönköping", region: "Jönköpings län", country: "Sverige" },
  application_contacts: [{ name: "Jessica", email: "j@example.se", telephone: "070" }],
};

describe("parseJobtech", () => {
  it("reads a search response's hits with text, place and dates", () => {
    const [job] = parseJobtech({ total: { value: 1 }, hits: [AD] });
    expect(job).toMatchObject({
      externalId: "31871737",
      company: "Jönköpings kommun",
      title: "Speciallärare till Djupadalsskolan",
      location: "Jönköping · Jönköpings län · Sverige",
      remote: false,
      employmentType: "full_time",
      work: { kind: "education" },
      postedAt: Date.parse("2026-12-18T11:38:58Z"),
      validThrough: Date.parse("2027-02-05T23:59:59Z"),
      url: "https://arbetsformedlingen.se/platsbanken/annonser/31871737",
      text: "Jönköpings kommun är en stor arbetsgivare.",
    });
    expect(JSON.stringify(job)).not.toContain("j@example.se");
  });

  it("reads a snapshot array and drops removed ads", () => {
    const jobs = parseJobtech([AD, { ...AD, id: 2, removed: true }]);
    expect(jobs.map((job) => job.externalId)).toEqual(["31871737"]);
  });

  it("refuses another shape", () => {
    expect(() => parseJobtech({ ads: [] })).toThrow(FeedShapeError);
  });
});
