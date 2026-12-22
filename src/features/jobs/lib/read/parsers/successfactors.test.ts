import { describe, expect, it } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { SF_HOST } from "../careers";
import { contentHash } from "../normalize";
import { readSuccessFactors } from "../successfactors";
import {
  feedJobs,
  parseSfFeed,
  parseSfSearch,
  sfCompanyName,
  sfDate,
  sfPlace,
  sfSearchUrl,
  withPost,
} from "./successfactors";

const HOST = "jobs.example.com";

// Shaped like a SuccessFactors career site's search page (trimmed): a results table, one row per job.
const row = (id: string, title: string, place: string, date: string) => `
<tr class="data-row">
  <td class="colTitle" headers="hdrTitle">
    <span class="jobTitle hidden-phone">
      <a href="/job/Somewhere-${id}/${id}/" class="jobTitle-link">${title}</a>
    </span>
    <div class="jobdetail-phone visible-phone">
      <span class="jobTitle visible-phone"><a class="jobTitle-link" href="/job/Somewhere-${id}/${id}/">${title}</a></span>
      <span class="jobDate visible-phone">${date} </span>
    </div>
  </td>
  <td class="colLocation hidden-phone" headers="hdrLocation"><span class="jobLocation"> ${place} </span></td>
  <td class="colDate hidden-phone" nowrap="nowrap" headers="hdrDate"><span class="jobDate">${date} </span></td>
</tr>`;

const page = (rows: string[], from: number, total: number) => `<html><body>
<span class="paginationLabel" aria-label="Results ${from} – ${from + rows.length - 1}">Results <b>${from} – ${from + rows.length - 1}</b> of <b>${total.toLocaleString("en-US")}</b></span>
<table id="searchresults">${rows.join("")}</table></body></html>`;

// Career Site Builder tiles, the newer layout.
const TILES = `<ul id="job-tile-list">
<li class="job-tile job-id-1450000001" data-url="/job/Berlin-Data-Analyst/1450000001/">
  <a class="jobTitle-link" href="/job/Berlin-Data-Analyst/1450000001/">Data Analyst (m/w/d)</a>
  <span id="job-1450000001-desktop-section-location-label" aria-describedby="job-1450000001-desktop-section-location-value" class="section-label">Standort</span>
  <div id="job-1450000001-desktop-section-location-value" class="section-value">Berlin, DE, 10115</div>
  <span id="job-1450000001-desktop-section-date-label" aria-describedby="job-1450000001-desktop-section-date-value" class="section-label">Datum</span>
  <div id="job-1450000001-desktop-section-date-value" class="section-value">20.12.2026</div>
</li></ul><span class="paginationLabel">Ergebnisse <b>1 – 1</b> von <b>1</b></span>`;

const FEED = `<?xml version="1.0" encoding="UTF-8" ?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Example Careers</title><description>Example Careers</description><item><title>Territory Manager (Makati, PH, 1231)</title><description><![CDATA[&lt;p&gt;Grow the brand with doctors.&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Visit clinics&lt;/li&gt;&lt;/ul&gt;]]></description><link>https://jobs.example.com/job/Makati-Territory-Manager-1231/1453727533/</link><guid isPermaLink="false">1453727533</guid><g:id>1453727533</g:id><g:expiration_date>2027-01-19</g:expiration_date><g:employer>exampleRMK</g:employer><g:location>Makati, PH, 1231</g:location></item><item><title>Elsewhere</title><description>x</description><link>https://other.example.org/job/x/1/</link><g:id>1111111</g:id></item></channel></rss>`;

describe("SuccessFactors search pages", () => {
  it("reads a results table: title, place, date, link, as list entries", () => {
    const { jobs, total } = parseSfSearch(
      page(
        [
          row(
            "1441110833",
            "Coordinator HR Services - Contract",
            'St. Louis, MO, US, 63102 <small class="nobr">+2 more&hellip;</small>',
            "Dec 20, 2026",
          ),
        ],
        1,
        1981,
      ),
      HOST,
      "Example",
    );
    expect(total).toBe(1981);
    expect(jobs).toEqual([
      expect.objectContaining({
        externalId: "1441110833",
        company: "Example",
        title: "Coordinator HR Services - Contract",
        location: "St. Louis, MO, United States",
        postedAt: Date.UTC(2026, 11, 20),
        url: "https://jobs.example.com/job/Somewhere-1441110833/1441110833/",
        text: "",
        listingOnly: true,
      }),
    ]);
  });

  it("reads Career Site Builder tiles and a German date", () => {
    const { jobs, total } = parseSfSearch(TILES, HOST, "Example");
    expect(total).toBe(1);
    expect(jobs[0]).toMatchObject({
      externalId: "1450000001",
      title: "Data Analyst (m/w/d)",
      location: "Berlin, Germany",
      postedAt: Date.UTC(2026, 11, 20),
    });
  });

  it("refuses a page that is no search page", () => {
    expect(() =>
      parseSfSearch("<html><title>Just a moment...</title></html>", HOST, "X"),
    ).toThrow();
  });

  it("reads dates as the site's language writes them, and leaves an unclear one out", () => {
    expect(sfDate("Dec 20, 2026")).toBe(Date.UTC(2026, 11, 20));
    expect(sfDate("20 Dec 2026")).toBe(Date.UTC(2026, 11, 20));
    expect(sfDate("2026-12-20")).toBe(Date.UTC(2026, 11, 20));
    expect(sfDate("20/12/2026")).toBe(Date.UTC(2026, 11, 20));
    expect(sfDate("03/04/2026")).toBeNull();
    expect(sfDate("gestern")).toBeNull();
  });

  it("names the country, so the place finder reads it", () => {
    expect(sfPlace("Ludwigshafen, DE")).toBe("Ludwigshafen, Germany");
    expect(sfPlace("Vevey, VD, CH, 1800")).toBe("Vevey, VD, Switzerland");
    expect(sfPlace("Remote")).toBe("Remote");
    for (const [place, read] of [
      ["Mainz, DE 55129", "Mainz, Germany"],
      ["Blenheim, Marlborough, NZL, 7201", "Blenheim, Marlborough, New Zealand"],
      ["NL", "Netherlands"],
      ["DE", "Germany"],
      ["CA", "CA"],
    ])
      expect(sfPlace(place!)).toBe(read);
  });

  it("knows a US state written without its country", () => {
    for (const [place, read] of [
      ["Atlanta, GA", "Atlanta, GA, United States"],
      ["Irvine, CA", "Irvine, CA, United States"],
      ["Wilmington, DE 19801", "Wilmington, DE, United States"],
      ["Berlin, DE", "Berlin, Germany"],
      ["Bobenheim-Roxheim, DE", "Bobenheim-Roxheim, Germany"],
      ["Montreal, CA", "Montreal, Canada"],
      ["Ontario, CA", "Ontario, Canada"],
      ["Berlin, DEU", "Berlin, Germany"],
      ["Amsterdam, NL", "Amsterdam, Netherlands"],
    ])
      expect(sfPlace(place!)).toBe(read);
  });

  it("takes only a career site's host as a token", () => {
    expect(SF_HOST.test("jobdetails.nestle.com")).toBe(true);
    expect(SF_HOST.test("basf.jobs")).toBe(true);
    expect(SF_HOST.test("jobs.example.com/search")).toBe(false);
    expect(SF_HOST.test("localhost")).toBe(false);
    expect(sfSearchUrl(HOST, 20)).toBe(
      "https://jobs.example.com/search/?q=&sortColumn=referencedate&sortDirection=desc&startrow=20",
    );
  });
});

describe("SuccessFactors job feed", () => {
  it("gives the post text by job id, the place cut from the title, and skips other hosts", () => {
    const posts = parseSfFeed(FEED, HOST);
    expect([...posts.keys()]).toEqual(["1453727533"]);
    const post = posts.get("1453727533")!;
    expect(post.title).toBe("Territory Manager");
    expect(post.location).toBe("Makati, Philippines");
    expect(post.text).toContain("Grow the brand with doctors.");
    expect(post.text).toContain("Visit clinics");
    expect(post.text).not.toContain("<p>");
    expect(sfCompanyName(FEED)).toBe("Example");
  });

  it("reads the same job the next day, though the feed's end date moves on a day", () => {
    const read = (xml: string) => feedJobs(parseSfFeed(xml, HOST), "Example").map(contentHash);
    const tomorrow = FEED.replace("2027-01-19", "2027-01-20");
    expect(tomorrow).not.toBe(FEED);
    expect(read(tomorrow)).toEqual(read(FEED));
  });

  it("makes a list entry whole with its post", () => {
    const [listed] = parseSfSearch(
      page([row("1453727533", "Territory Manager", "Makati, PH, 1231", "Dec 19, 2026")], 1, 1),
      HOST,
      "Example",
    ).jobs;
    const job = withPost(listed!, parseSfFeed(FEED, HOST).get("1453727533"));
    expect(job.listingOnly).toBe(false);
    expect(job.text).toContain("Visit clinics");
    expect(withPost(listed!, undefined)).toBe(listed);
  });
});

describe("readSuccessFactors", () => {
  const ids = (from: number, n: number) =>
    Array.from({ length: n }, (_, i) => String(1_000_000 + from + i));
  const site = (all: string[], feed = FEED) => {
    const asked: string[] = [];
    const text = async (url: URL) => {
      asked.push(url.pathname + url.search);
      if (url.pathname === "/sitemal.xml") return feed;
      const start = Number(url.searchParams.get("startrow"));
      const rows = all
        .slice(start, start + 10)
        .map((id) => row(id, `Job ${id}`, "Paris, FR", "Dec 20, 2026"));
      return page(rows, start + 1, all.length);
    };
    return { asked, text };
  };

  it("reads every page of a site not read yet, then the feed", async () => {
    const all = ids(0, 25);
    const { asked, text } = site(all);
    const read = await readSuccessFactors(
      HOST,
      "Example",
      { text, feed: text },
      async () => new Map(),
      {
        deadline: Date.now() + 60_000,
        full: false,
      },
    );
    expect(read.raws.map((job) => job.externalId)).toEqual(all);
    expect(read.incremental).toBe(false);
    expect(read.company).toBe("Example");
    expect(asked.filter((path) => path.startsWith("/search/"))).toHaveLength(3);
    expect(asked.at(-1)).toBe("/sitemal.xml");
  });

  it("a day read stops at the first page it already holds and closes nothing", async () => {
    const all = ids(0, 40);
    const { asked, text } = site(all);
    const stored = new Map(all.slice(5).map((id) => [id, 1]));
    const read = await readSuccessFactors(
      HOST,
      "Example",
      { text, feed: text },
      async (wanted) => new Map(wanted.filter((id) => stored.has(id)).map((id) => [id, 1])),
      { deadline: Date.now() + 60_000, full: false },
    );
    expect(asked.filter((path) => path.startsWith("/search/"))).toHaveLength(2);
    expect(asked.at(-1)).toBe("/sitemal.xml");
    expect(read.raws).toHaveLength(20);
    expect(read.incremental).toBe(true);
  });

  it("doesn't ask for the feed on a day without a new job", async () => {
    const { asked, text } = site(ids(0, 40));
    const read = await readSuccessFactors(
      HOST,
      "Example",
      { text, feed: text },
      async (wanted) => new Map(wanted.map((id) => [id, 1])),
      { deadline: Date.now() + 60_000, full: false },
    );
    expect(asked).toHaveLength(1);
    expect(read.raws).toHaveLength(10);
    expect(read.incremental).toBe(true);
  });

  it("takes the feed as the list when the search page is a script widget", async () => {
    const widget = `<html><script src="/platform/js/j2w/j2w.fallbacks.js"></script><div id="root"></div></html>`;
    const text = async (url: URL) => (url.pathname === "/sitemal.xml" ? FEED : widget);
    const read = await readSuccessFactors(HOST, "X", { text, feed: text }, async () => new Map(), {
      deadline: Date.now() + 60_000,
      full: false,
    });
    expect(read.raws).toEqual([
      expect.objectContaining({
        externalId: "1453727533",
        company: "X",
        title: "Territory Manager",
        location: "Makati, Philippines",
        postedAt: null,
      }),
    ]);
    expect(read.raws[0]!.listingOnly).toBeUndefined();
    expect(read.incremental).toBe(false);
  });

  it("takes the feed when the page shows a total but hardly any rows, and fails when that feed does", async () => {
    const rows = (n: number) =>
      ids(0, n).map((id) => row(id, "Buyer", "Paris, FR", "Dec 20, 2026"));
    const read = (n: number, feed: () => Promise<string>) =>
      readSuccessFactors(
        HOST,
        "X",
        { text: async () => page(rows(n), 1, 170), feed },
        async () => new Map(),
        { deadline: Date.now() + 60_000, full: true },
      );
    for (const n of [0, 1])
      expect((await read(n, async () => FEED)).raws.map((job) => job.externalId)).toEqual([
        "1453727533",
      ]);
    // Not an empty site: that would close every job we hold.
    await expect(read(0, () => Promise.reject(new JobReadError("timeout")))).rejects.toThrow();
  });

  it("keeps what it listed when a later page is refused, and the feed is optional", async () => {
    const all = ids(0, 30);
    const text = async (url: URL) => {
      if (url.pathname === "/sitemal.xml") throw new JobReadError("not_found");
      if (url.searchParams.get("startrow") !== "0")
        throw new JobReadError("blocked", { detail: "http_429" });
      return page(
        all.slice(0, 10).map((id) => row(id, `Job ${id}`, "Lyon, FR", "Dec 20, 2026")),
        1,
        30,
      );
    };
    const read = await readSuccessFactors(
      HOST,
      "Example",
      { text, feed: text },
      async () => new Map(),
      {
        deadline: Date.now() + 60_000,
        full: true,
      },
    );
    expect(read.raws).toHaveLength(10);
    expect(read.incremental).toBe(true);
    expect(read.raws.every((job) => job.listingOnly)).toBe(true);
  });
});
