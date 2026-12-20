import { describe, expect, it } from "vitest";
import { jobscoreCompanyName, jobscoreFeedUrl, parseJobscore } from "./jobscore";
import { FeedShapeError } from "./shared";

// Shaped like careers.jobscore.com/jobs/maqsoftware/feed.json on 2026-12-21 (trimmed).
const FEED = {
  publisher: "JobScore",
  title: "MAQ Software Careers",
  company_name: "MAQ Software",
  company_code: "maqsoftware",
  jobs: [
    {
      id: "c3km2TX6DfEAmDz9s96dpy",
      title: "Communications Specialist",
      company_name: "MAQ Software",
      apply_url:
        "https://careers.jobscore.com/apply_flow/applications/go?job_id=c3km2TX6DfEAmDz9s96dpy&ref=rss&sid=68",
      detail_url:
        "https://careers.jobscore.com/careers/maqsoftware/jobs/communications-specialist-c3km2TX6DfEAmDz9s96dpy?ref=rss&sid=68",
      department: "Content Engineering",
      location: "Plano, TX",
      city: "Plano",
      state: "TX",
      country: "US",
      experience_level: "Mid-Level",
      opened_date: "2026-11-19T19:55:47.905Z",
      description:
        '<h1 style="text-align:center;"><strong>Communications Specialist<br></strong>Plano, Texas</h1><h2><strong>About MAQ Software</strong></h2><p>MAQ Software helps Fortune 500 companies modernize their data.</p>',
      created_on: "2026-11-19T19:55:48.166Z",
      job_type: "Full Time",
      remote: "No | Must be able to work onsite all of the time",
    },
    {
      id: "rEmOtE1",
      title: "Data Engineer",
      detail_url: "https://careers.jobscore.com/careers/acme/jobs/data-engineer-rEmOtE1",
      location: "",
      country: "CA",
      experience_level: "Entry Level",
      opened_date: "2026-12-01T10:00:00Z",
      job_type: "Contract",
      remote: "Yes | Fully remote",
    },
    { id: "elsewhere", title: "Bad link", detail_url: "https://evil.example.com/jobs/1" },
  ],
};

describe("parseJobscore", () => {
  it("reads title, place, date, type and the post link without the feed's tracking", () => {
    const jobs = parseJobscore(FEED, "MAQ Software");
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({
      externalId: "c3km2TX6DfEAmDz9s96dpy",
      company: "MAQ Software",
      title: "Communications Specialist",
      // A US state already names the country.
      location: "Plano, TX",
      remote: false,
      employmentType: "full_time",
      postedAt: Date.parse("2026-11-19T19:55:47.905Z"),
      url: "https://careers.jobscore.com/careers/maqsoftware/jobs/communications-specialist-c3km2TX6DfEAmDz9s96dpy",
    });
    expect(jobs[0]!.text).toContain("MAQ Software helps Fortune 500 companies");
  });

  it("marks a remote post and names its country when it gives no town", () => {
    const job = parseJobscore(FEED, "Acme")[1]!;
    expect(job).toMatchObject({
      location: "Remote · Canada",
      remote: true,
      employmentType: "contract",
      seniority: "junior",
    });
  });

  it("names the company from the feed and builds the feed address", () => {
    expect(jobscoreCompanyName(FEED)).toBe("MAQ Software");
    expect(jobscoreFeedUrl("maqsoftware")).toBe(
      "https://careers.jobscore.com/jobs/maqsoftware/feed.json",
    );
  });

  it("refuses an answer that isn't a job feed", () => {
    expect(() => parseJobscore({ error: "not found" }, "Acme")).toThrow(FeedShapeError);
  });
});
