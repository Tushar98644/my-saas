import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import * as publish from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyEntry } from "@/lib/job-feed/public-pages";
import type { JobSourceId } from "@/lib/job-feed/types";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-companies-hub.json";
import { isLeanPath } from "../paths";
import { ORIGIN } from "../testing";
import { expectLikeLive, jsonLdTypes, livePage, type LivePage } from "../testing-live";
import { companiesHubFor, companiesRoute, renderCompaniesHub } from "./companies-hub";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// The day's company list behind the saved live pages (2026-12-13): the 100 companies the tables show, then the
// rest as one-job companies whose first hiring system makes the live counts per system (feeds and none after).
type DayFixture = {
  total: number;
  companies: (typeof live)["companies"];
  systems: Record<string, number>;
};
function dayList(day: DayFixture = live): CompanyEntry[] {
  const shown = day.companies.map((company) => ({
    ...company,
    sources: company.sources as JobSourceId[],
    remote: 0,
    hybrid: 0,
    boards: [],
    names: [company.name],
    careers: null,
    newest: 0,
  }));
  const left = new Map(Object.entries(day.systems) as [JobSourceId, number][]);
  for (const company of shown) {
    const source = company.sources[0];
    if (source && left.has(source)) left.set(source, left.get(source)! - 1);
  }
  const rest: CompanyEntry[] = [];
  const add = (sources: JobSourceId[]) =>
    rest.push({
      ...shown[0]!,
      slug: `filler-${rest.length}`,
      name: `Filler ${rest.length}`,
      jobs: 1,
      startup: false,
      yc: null,
      sources,
    });
  for (const [source, n] of left) for (let i = 0; i < n; i += 1) add([source]);
  while (shown.length + rest.length < day.total) add([]);
  return [...shown, ...rest];
}
const LIST = { companies: dayList() };
// A language whose live page was read on another day (es, a day apart) renders from its own list.
const listIn = (locale: string) => {
  const own = (live as { byLocale?: Record<string, DayFixture> }).byLocale?.[locale];
  return own ? { companies: dayList(own) } : LIST;
};
const PAGES = live.pages as Record<string, LivePage>;

describe("the lean companies hub", () => {
  it("prints the live page's head, words and links in every language", async () => {
    expect(LIST.companies).toHaveLength(live.total);
    for (const [key, page] of Object.entries(PAGES)) {
      const { locale } = livePage(key);
      const html = await renderCompaniesHub(locale as Locale, listIn(locale), TEST_ASSETS);
      // The A to Z directory's letters, added on 2026-12-15.
      expectLikeLive(html, page, key, (path) =>
        /^(?:\/[a-z-]+)?\/companies\/a-z\/[a-z0-9-]+$/.test(path),
      );
      expect(jsonLdTypes(html), key).toEqual(["BreadcrumbList"]);
      expect(html, key).not.toMatch(/<meta name=robots/);
    }
  });

  it("lists 40 startups and the 60 companies with the most jobs, names linked, with the route's name", async () => {
    const html = await renderCompaniesHub("en", LIST, TEST_ASSETS);
    expect(html.match(/<tr><th scope=row>/g)).toHaveLength(100);
    expect(html).toContain("<caption class=sr>Startups hiring now</caption>");
    expect(html).toMatch(/<body class=site-v2 data-r="\/companies">/);
    expect(companiesRoute("fr")).toBe("/[lang]/companies");
  });

  it("prints the same bytes for the same list", async () => {
    const first = await renderCompaniesHub("de", LIST, TEST_ASSETS);
    expect(await renderCompaniesHub("de", { companies: dayList() }, TEST_ASSETS)).toBe(first);
  });

  // The A to Z letters (2026-12-15) took gzip from 4.5 KB to 4.75 KB.
  it("stays in its byte budget: 20 KB raw, 4.75 KB gzip", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderCompaniesHub(locale, LIST, TEST_ASSETS);
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(20 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(4.75 * 1024);
    }
  });

  it("shows its empty list with no read (only during `next build`)", async () => {
    const html = await renderCompaniesHub("en", null, TEST_ASSETS);
    expect(html).toContain("Companies with open jobs on their own careers pages, read every day.");
    expect(html).toContain('<meta name=description content="0 companies with open jobs');
    expect(html).not.toContain("<table");
  });
});

describe("the companies hub route's answer", () => {
  it("renders in every published language, and is a 404 elsewhere without reading", async () => {
    for (const segment of ["en", "es", "pt-br", "fr", "de"])
      expect((await companiesHubFor(segment, async () => LIST, TEST_ASSETS)).status).toBe(200);
    const read = vi.fn(async () => LIST);
    const page = await companiesHubFor("xx", read, TEST_ASSETS);
    expect(page).toMatchObject({ status: 404, noindex: true });
    const published = vi
      .spyOn(publish, "isPublished")
      .mockImplementation(async (locale) => locale !== "de");
    try {
      const german = await companiesHubFor("de", read, TEST_ASSETS);
      expect(german.status).toBe(404);
      expect(german.html).toMatch(/<html lang=de>/);
    } finally {
      published.mockRestore();
    }
    expect(read).not.toHaveBeenCalled();
  });

  it("throws when the read fails, so ISR keeps the last good page", async () => {
    await expect(
      companiesHubFor(
        "en",
        async () => {
          throw new Error("the read failed");
        },
        TEST_ASSETS,
      ),
    ).rejects.toThrow("the read failed");
  });

  it("is a lean path, so links to it are plain <a>", () => {
    expect(isLeanPath("/companies")).toBe(true);
    expect(isLeanPath("/pt-br/companies?ref=x")).toBe(true);
  });
});
