import { describe, expect, it } from "vitest";
import { hirehiveListUrl, parseHirehive } from "./hirehive";
import { FeedShapeError } from "./shared";

// Shaped like hirehive-testing-account.hirehive.com/api/v2/jobs on 2026-12-21 (trimmed).
const PAGE = {
  items: [
    {
      id: "job_QxZUlo",
      title: "Payroll Specialist ",
      location: "Dublin",
      state_code: null,
      country: { name: "Ireland", code: "IE" },
      salary: null,
      description: {
        html: "<p>Runs <strong>payroll</strong> for 300 people.</p>",
        text: "Runs payroll for 300 people.",
      },
      category: { id: "cat_cQIJoW", name: "HR" },
      type: { type: "FullTime", name: "Full Time" },
      experience: { type: "EntryLevel", name: "Entry Level" },
      language: { name: "English", code: "en-IE" },
      published_date: "2026-12-16T10:36:01.3Z",
      created_date: "2026-12-15T10:35:50.67Z",
      hosted_url: "https://acme.hirehive.com/payroll-specialist-dublin-QxZUlo?source=CareerSite",
      compensation_tiers: [
        {
          label: "Base",
          type: "range",
          interval: "year",
          currency_code: "EUR",
          currency_symbol: "€",
          min_value: 45000,
          max_value: 52000,
          information: null,
        },
      ],
    },
    {
      id: 42,
      title: "Support Engineer",
      location: "Remote",
      country: { name: "United Kingdom", code: "GB" },
      description: { html: null, text: " Helps customers. " },
      type: { type: "Contract", name: "Contract" },
      experience: { type: "Senior", name: "Senior" },
      published_date: "2026-12-10T09:00:00Z",
      hosted_url: "https://acme.hirehive.com/support-engineer-42",
      compensation_tiers: [],
    },
    { id: "job_x", title: "Elsewhere", hosted_url: "https://evil.example.com/job" },
    { id: "job_y", title: "No link" },
  ],
  meta: { page_size: 100, page: 1, total_items: 4, total_pages: 1 },
};

describe("parseHirehive", () => {
  it("reads title, place, type, level, date, pay and the post link", () => {
    const jobs = parseHirehive(PAGE, "Acme", "acme.hirehive.com");
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({
      externalId: "job_QxZUlo",
      company: "Acme",
      title: "Payroll Specialist",
      location: "Dublin",
      remote: false,
      employmentType: "full_time",
      seniority: "junior",
      postedAt: Date.parse("2026-12-16T10:36:01.3Z"),
      url: "https://acme.hirehive.com/payroll-specialist-dublin-QxZUlo",
      text: "Runs payroll for 300 people.",
      pay: { min: 45000, max: 52000, currency: "EUR", period: "year" },
    });
  });

  it("reads a remote post with a plain-text body and no pay", () => {
    const job = parseHirehive(PAGE, "Acme", "acme.hirehive.com")[1]!;
    expect(job).toMatchObject({
      externalId: "42",
      location: "Remote, United Kingdom",
      remote: true,
      employmentType: "contract",
      seniority: "senior",
      text: "Helps customers.",
    });
    expect(job.pay).toBeUndefined();
  });

  it("refuses a body that is no page of jobs", () => {
    expect(() => parseHirehive({ title: "Not Found" }, "Acme", "acme.hirehive.com")).toThrow(
      FeedShapeError,
    );
  });

  it("asks for 100 a page", () => {
    expect(hirehiveListUrl("acme")).toBe("https://acme.hirehive.com/api/v2/jobs?page_size=100");
  });
});
