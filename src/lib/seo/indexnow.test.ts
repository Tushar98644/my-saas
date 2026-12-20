import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  INDEXNOW_BATCH,
  INDEXNOW_POST,
  INDEXNOW_KEY,
  accepted,
  changedUrls,
  indexNowPayloads,
  keyFilePath,
  nextState,
  parseSitemap,
  parseSitemapIndex,
  stateOf,
} from "./indexnow";

const SITE = "https://www.ottosensei.com";
const XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url>
<loc>https://www.ottosensei.com</loc>
<lastmod>2026-11-22</lastmod>
</url>
<url>
<loc>https://www.ottosensei.com/compare/rezi?a=1&amp;b=2</loc>
<lastmod>2026-11-18</lastmod>
</url>
<url>
<loc>https://www.ottosensei.com/privacy</loc>
</url>
</urlset>`;

describe("IndexNow", () => {
  it("serves the key from a file at the site root that holds only the key", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(keyFilePath()).toBe(`/${INDEXNOW_KEY}.txt`);
    const file = new URL(`../../../public${keyFilePath()}`, import.meta.url);
    expect(readFileSync(file, "utf8").trim()).toBe(INDEXNOW_KEY);
  });

  it("reads each URL and its lastmod from a sitemap, decoding entities", () => {
    expect(parseSitemap(XML)).toEqual([
      { url: SITE, lastmod: "2026-11-22" },
      { url: `${SITE}/compare/rezi?a=1&b=2`, lastmod: "2026-11-18" },
      { url: `${SITE}/privacy`, lastmod: "" },
    ]);
  });

  it("reads every sitemap a sitemap index names, each once", () => {
    const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap>
<loc>https://www.ottosensei.com/sitemap.xml</loc>
<lastmod>2026-12-16</lastmod>
</sitemap>
<sitemap><loc>https://www.ottosensei.com/sitemaps/startup-jobs.xml</loc></sitemap>
<sitemap><loc>https://www.ottosensei.com/sitemaps/companies.xml?a=1&amp;b=2</loc></sitemap>
<sitemap><loc>https://www.ottosensei.com/sitemap.xml</loc></sitemap>
</sitemapindex>`;
    expect(parseSitemapIndex(index)).toEqual([
      "https://www.ottosensei.com/sitemap.xml",
      "https://www.ottosensei.com/sitemaps/startup-jobs.xml",
      "https://www.ottosensei.com/sitemaps/companies.xml?a=1&b=2",
    ]);
    expect(parseSitemapIndex("<urlset></urlset>")).toEqual([]);
  });

  it("sends nothing the first time, then only new, moved and removed pages, sitemap by sitemap", () => {
    const entries = parseSitemap(XML);
    const first = { "/sitemap.xml": entries };
    expect(changedUrls(first, null)).toEqual([]);
    const seen = nextState(first);
    expect(changedUrls(first, seen)).toEqual([]);
    const later = [
      { url: SITE, lastmod: "2026-11-23" },
      { url: `${SITE}/resume-builder`, lastmod: "2026-11-23" },
      { url: `${SITE}/new-page`, lastmod: "2026-11-23" },
    ];
    // A sitemap seen for the first time is only remembered: the engines already crawl it.
    const companies = [{ url: `${SITE}/companies/acme`, lastmod: "2026-12-15" }];
    expect(
      changedUrls({ "/sitemap.xml": later, "/sitemaps/companies.xml": companies }, seen),
    ).toEqual([
      SITE,
      `${SITE}/resume-builder`,
      `${SITE}/new-page`,
      `${SITE}/compare/rezi?a=1&b=2`,
      `${SITE}/privacy`,
    ]);
    const both = nextState({ "/sitemap.xml": later, "/sitemaps/companies.xml": companies });
    expect(
      changedUrls(
        {
          "/sitemap.xml": later,
          "/sitemaps/companies.xml": [{ url: `${SITE}/companies/acme`, lastmod: "2026-12-16" }],
        },
        both,
      ),
    ).toEqual([`${SITE}/companies/acme`]);
  });

  it("keeps what a run had no time to send for the next run", () => {
    const entry = (path: string, lastmod: string) => ({ url: `${SITE}${path}`, lastmod });
    const before = nextState({
      "/a.xml": [entry("/same", "1"), entry("/moved", "1"), entry("/gone", "1")],
    });
    const now = { "/a.xml": [entry("/same", "1"), entry("/moved", "2"), entry("/new", "2")] };
    const urls = changedUrls(now, before);
    expect(urls).toEqual([`${SITE}/moved`, `${SITE}/new`, `${SITE}/gone`]);

    const stopped = nextState(now, before, new Set(urls.slice(1)));
    expect(changedUrls(now, stopped)).toEqual([`${SITE}/new`, `${SITE}/gone`]);
    expect(changedUrls(now, nextState(now, stopped))).toEqual([]);
    // Seen for the first time: remembered whole, even when a page of it waits in another sitemap.
    expect(changedUrls(now, nextState(now, null, new Set([`${SITE}/new`])))).toEqual([]);
  });

  it("reads a state file from before 2026-12-16 as /sitemap.xml's", () => {
    expect(stateOf({ [SITE]: "2026-11-22" })).toEqual({
      sitemaps: { "/sitemap.xml": { [SITE]: "2026-11-22" } },
    });
    expect(stateOf(null)).toBeNull();
    const state = nextState({ "/sitemap.xml": [] });
    expect(stateOf(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it("posts only the site's own URLs, with the key's location, a small batch at a time", () => {
    const urls = [`${SITE}/a`, "https://elsewhere.example.com/b", "not a url"];
    expect(indexNowPayloads(SITE, urls)).toEqual([
      {
        host: "www.ottosensei.com",
        key: INDEXNOW_KEY,
        keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
        urlList: [`${SITE}/a`],
      },
    ]);
    const many = Array.from({ length: INDEXNOW_POST * 2 + 1 }, (_, i) => `${SITE}/p/${i}`);
    expect(indexNowPayloads(SITE, many).map((payload) => payload.urlList.length)).toEqual([
      INDEXNOW_POST,
      INDEXNOW_POST,
      1,
    ]);
    // Never more than the protocol takes, whatever size is asked for.
    const most = Array.from({ length: INDEXNOW_BATCH + 1 }, (_, i) => `${SITE}/p/${i}`);
    expect(
      indexNowPayloads(SITE, most, INDEXNOW_KEY, 50_000).map((payload) => payload.urlList.length),
    ).toEqual([INDEXNOW_BATCH, 1]);
    expect(indexNowPayloads(SITE, [])).toEqual([]);
  });

  it("counts 200 and 202 as received", () => {
    expect([200, 202, 400, 403, 422, 429].map(accepted)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
  });
});
