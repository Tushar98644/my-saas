import { describe, expect, it } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { readPhenom } from "../phenom";
import { parsePhenomSearch, phenomData, phenomSearchUrl } from "./phenom";
import { phenomSite } from "../careers";

// Shaped like a Phenom career site's search page (trimmed): the page's data object, then the rest of the page.
const ddo = (jobs: unknown[], total: number) =>
  JSON.stringify({
    siteConfig: { status: "success", data: { note: 'a } brace and a " quote in a string' } },
    eagerLoadRefineSearch: {
      status: 200,
      hits: jobs.length,
      totalHits: total,
      data: {
        jobs,
        aggregations: [
          {
            field: "country",
            value: { India: 302, Switzerland: 119, "United States of America": 80 },
          },
          { field: "type", value: { "Full time": 1224 } },
        ],
      },
    },
  });

const page = (jobs: unknown[], total: number) =>
  `<html><head><script>var phApp = phApp || {}; phApp.ddo = ${ddo(jobs, total)}; phApp.experimentData = {};</script></head><body></body></html>`;

const JOB = {
  jobId: "202604-110330",
  jobSeqNo: "ROCHGLOBAL202604110330EXTERNALENGLOBAL",
  title: "Senior Cybersecurity Analyst - Policy Based Access",
  location: "Pune, Mahārāshtra, India",
  multi_location: ["Pune, Mahārāshtra, India", "Basel, Basel-City, Switzerland"],
  type: "Full time",
  postedDate: "2026-08-25T00:00:00.000+0000",
  descriptionTeaser:
    "Architect and manage access&nbsp;<b>control</b> in a global healthcare company.",
  applyUrl: "https://example.wd3.myworkdayjobs.com/ext/job/1",
};

describe("Phenom search pages", () => {
  const site = phenomSite("careers.example.com/global/en");

  it("takes a host and its site path as the token", () => {
    expect(site).toEqual({
      host: "careers.example.com",
      base: "https://careers.example.com/global/en",
    });
    expect(phenomSearchUrl(site, 20)).toBe(
      "https://careers.example.com/global/en/search-results?from=20&s=1",
    );
    expect(() => phenomSite("careers.example.com")).toThrow();
    expect(() => phenomSite("careers.example.com/global/en/../x")).toThrow();
  });

  it("reads the page's data object, braces and quotes in strings included", () => {
    expect(phenomData(page([], 0))).toMatchObject({ eagerLoadRefineSearch: { totalHits: 0 } });
    expect(() => phenomData("<html>Just a moment...</html>")).toThrow();
  });

  it("reads jobs: title, every place, type, date, summary and the job's own page", () => {
    const { jobs, total, countries } = parsePhenomSearch(
      page([JOB, { title: "no id" }], 1250),
      site,
      "Example",
    );
    expect(total).toBe(1250);
    expect(countries).toEqual({ India: 302, Switzerland: 119, "United States of America": 80 });
    expect(jobs).toEqual([
      {
        externalId: "202604-110330",
        company: "Example",
        title: "Senior Cybersecurity Analyst - Policy Based Access",
        location: "Pune, Mahārāshtra, India · Basel, Basel-City, Switzerland",
        remote: false,
        employmentType: "full_time",
        postedAt: Date.UTC(2026, 7, 25),
        validThrough: null,
        url: "https://careers.example.com/global/en/job/ROCHGLOBAL202604110330EXTERNALENGLOBAL/Senior-Cybersecurity-Analyst-Policy-Based-Access",
        text: "Architect and manage access control in a global healthcare company.",
        excerpt: true,
      },
    ]);
  });

  it("refuses a page without the search data", () => {
    expect(() =>
      parsePhenomSearch(`<script>phApp.ddo = {"siteConfig":{}};</script>`, site, "Example"),
    ).toThrow();
  });
});

describe("readPhenom", () => {
  const site = phenomSite("careers.example.com/global/en");
  const jobs = Array.from({ length: 25 }, (_, i) => ({ ...JOB, jobId: `R${i}`, jobSeqNo: null }));

  it("reads every page of the site and closes what it no longer lists", async () => {
    const asked: string[] = [];
    const text = async (url: URL) => {
      asked.push(url.search);
      const from = Number(url.searchParams.get("from"));
      return page(jobs.slice(from, from + 10), jobs.length);
    };
    const read = await readPhenom(site, "Example", { text }, Date.now() + 60_000);
    expect(read.raws.map((job) => job.externalId)).toEqual(jobs.map((job) => job.jobId));
    expect(read.incremental).toBe(false);
    expect(asked).toEqual(["?from=0&s=1", "?from=10&s=1", "?from=20&s=1"]);
  });

  it("keeps what it listed when a later page is refused, and closes nothing", async () => {
    const text = async (url: URL) => {
      if (url.searchParams.get("from") !== "0")
        throw new JobReadError("blocked", { detail: "http_429" });
      return page(jobs.slice(0, 10), jobs.length);
    };
    const read = await readPhenom(site, "Example", { text }, Date.now() + 60_000);
    expect(read.raws).toHaveLength(10);
    expect(read.incremental).toBe(true);
  });
});
