import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import * as publish from "@/i18n/publish";
import { parseBoardQuery } from "@/lib/board/query";
import { resetEnvForTests } from "@/lib/env";
import type { StartupSlice } from "@/lib/job-feed/public-pages";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-startup-jobs.json";
import { isLeanPath } from "../paths";
import { ORIGIN, siteLinks } from "../testing";
import { expectLiveHead, jsonLdTypes, livePage, type LivePage } from "../testing-live";
import {
  newestRows,
  renderStartupHub,
  startupFacetFor,
  startupFacetRoute,
  startupHubFor,
  startupJobsRoute,
} from "./startup-jobs";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/lib/seo-pages/kept", () => import("@/lib/seo-pages/kept-all"));

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// The day's reads behind the saved live pages (2026-12-13): the hub, and each facet's slice with the hub tallies
// its own read gave.
const HUB = live.hub as StartupSlice;
type FacetFixture = { hub: Partial<StartupSlice>; slice: StartupSlice };
const FACETS = live.facets as Record<string, FacetFixture>;
const PAGES = live.pages as Record<string, LivePage>;
const hubFor = (slug: string): StartupSlice => ({ ...HUB, ...FACETS[slug]!.hub });

// The pages were drawn anew on 2026-12-20: each keeps its live page's head, and every startup jobs page it linked.
function expectHeadAndPages(html: string, page: LivePage, key: string): void {
  expectLiveHead(html, page, key);
  const links = new Set(
    siteLinks(html, new URL(livePage(key).path, ORIGIN)).map((url) => url.pathname),
  );
  const lost = page.links.filter((link) => link.includes("/startup-jobs") && !links.has(link));
  expect(lost, `${key} pages lost`).toEqual([]);
}
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

async function facetPage(locale: Locale, slug: string, slice?: StartupSlice) {
  const hub = hubFor(slug);
  const page = await startupFacetFor(
    locale === "en" ? "en" : locale.toLowerCase(),
    slug,
    { hub: async () => hub, slice: async () => slice ?? FACETS[slug]!.slice },
    TEST_ASSETS,
  );
  return page;
}

describe("the lean startup jobs hub", () => {
  it("keeps the live page's head and its links to every startup jobs page, in every language", async () => {
    for (const [key, page] of Object.entries(PAGES)) {
      const { locale, path } = livePage(key);
      if (!/\/startup-jobs$/.test(path)) continue;
      const html = await renderStartupHub(locale as Locale, HUB, TEST_ASSETS);
      expectHeadAndPages(html, page, key);
      expect(jsonLdTypes(html), key).toEqual(["BreadcrumbList"]);
      expect(html, key).not.toContain("__next_f");
      expect(html, key).not.toMatch(/<meta name=robots/);
    }
  });

  it("lists the newest jobs, each opening on the board with no apply link or source named, and names the route", async () => {
    const html = await renderStartupHub("en", HUB, TEST_ASSETS);
    // The paywall (src/lib/job-feed/paywall.ts): a title links its post only where the source's terms ask for it.
    const rows = newestRows(HUB.jobs);
    const open = [...html.matchAll(/<h3><a href="\/\?job=([^"]+)" rel=nofollow>/g)];
    expect(rows).toHaveLength(15);
    expect(open.map(([, id]) => id)).toEqual(rows.map((job) => job.id));
    const list = /<section [^>]*class=sl>.*?<\/section>/s.exec(html)?.[0] ?? "";
    expect(list).toContain(rows[0]!.company);
    expect(list).not.toMatch(/greenhouse|ashby|lever\.co|workable|\bvia /i);
    expect(html).not.toContain("id=nt");
    // The rest of them, on the board with the same filter.
    expect(html).toContain('href="/?startup=1" rel=nofollow>See all startup jobs</a>');
    expect(html).toMatch(/<body class=site-v2 data-r="\/startup-jobs">/);
    expect(await renderStartupHub("de", HUB, TEST_ASSETS)).toContain(
      'data-r="/[lang]/startup-jobs"',
    );
    // The report is English only, so only English links it.
    expect(html).toContain("href=/startup-hiring-report");
    expect(await renderStartupHub("de", HUB, TEST_ASSETS)).not.toContain("startup-hiring-report");
  });

  it("prints the same bytes for the same read, so an unchanged day never rewrites its cache entry", async () => {
    for (const locale of ENABLED_LOCALES) {
      const first = await renderStartupHub(locale, HUB, TEST_ASSETS);
      expect(await renderStartupHub(locale, copy(HUB), TEST_ASSETS), locale).toBe(first);
    }
  });

  it("stays in its byte budget: 26 KB raw, 6 KB gzip", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderStartupHub(locale, HUB, TEST_ASSETS);
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(26 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(6 * 1024);
    }
  });

  it("has the board's filters as a plain form that opens the board with startups only", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderStartupHub(locale, HUB, TEST_ASSETS);
      const form = /<form class="?sf"?.*?<\/form>/s.exec(html)?.[0] ?? "";
      expect(form, locale).toMatch(/type="?hidden"? name="?startup"? value="?1"?/);
      const names = [...form.matchAll(/<select name="?(\w+)/g)].map((match) => match[1]);
      expect(names, locale).toEqual(["role", "country", "workplace", "level", "posted"]);
      // Every choice is one the board's address takes.
      for (const name of names) {
        const menu = form
          .split(/<select /)
          .find((part) => part.startsWith(`name=${name}`) || part.startsWith(`name="${name}"`))!;
        for (const [, value] of menu.matchAll(/<option value="?([\w]+)"?/g)) {
          const parsed = parseBoardQuery(new URLSearchParams({ [name!]: value! }));
          expect(parsed.ok && parsed.canonical, `${name}=${value}`).toBe(`${name}=${value}`);
        }
      }
    }
  });

  it("starts a page's filters from its own role, workplace or city", async () => {
    const role = (await facetPage("en", "engineering")).html;
    expect(role).toMatch(/<option value="?engineering"? selected/);
    const remote = (await facetPage("en", "remote")).html;
    expect(remote).toMatch(/<option value="?remote"? selected/);
  });

  it("shows its empty state with no read (only during `next build`)", async () => {
    const html = await renderStartupHub("en", null, TEST_ASSETS);
    expect(html).toContain(
      "Open jobs at startups, read every day from each startup's own job board.",
    );
    expect(html).toContain("<p class=u>");
    expect(html).not.toContain("class=sl");
  });

  it("shows at most three jobs of one startup while others have some, newest first", () => {
    const job = (id: string, company: string) => ({ ...HUB.jobs[0]!, id, company });
    const many = Array.from({ length: 20 }, (_, i) => job(`a${i}`, "Acme"));
    const others = Array.from({ length: 12 }, (_, i) => job(`b${i}`, `Other ${i}`));
    expect(newestRows([...many, ...others]).map(({ id }) => id)).toEqual([
      "a0",
      "a1",
      "a2",
      ...others.map(({ id }) => id),
    ]);
    // With nobody else to show, the same startup's jobs fill the list.
    expect(newestRows(many)).toEqual(many.slice(0, 15));
  });

  it("keeps the link and the name of a source whose terms ask for them", async () => {
    const jobs = HUB.jobs.map((job, i) =>
      i ? job : { ...job, source: "remoteok" as const, url: "https://remoteok.com/l/1" },
    );
    const html = await renderStartupHub("en", { ...HUB, jobs }, TEST_ASSETS);
    expect(html).toContain(
      "<h3><a href=https://remoteok.com/l/1 target=_blank rel=noopener aria-describedby=nt>",
    );
    expect(html).toContain("<span>via Remote OK</span>");
    expect(html.match(/<p id=nt hidden>/g)).toHaveLength(1);
  });
});

describe("a lean startup jobs facet", () => {
  it("keeps the live page's head and its links to the other pages: a role, a city and remote", async () => {
    for (const [key, page] of Object.entries(PAGES)) {
      const { locale, path } = livePage(key);
      const slug = /\/startup-jobs\/(.+)$/.exec(path)?.[1];
      if (!slug) continue;
      const result = await facetPage(locale as Locale, slug);
      expect(result.status, key).toBe(200);
      expect(result.noindex, key).toBe(false);
      expectHeadAndPages(result.html, page, key);
      expect(jsonLdTypes(result.html), key).toEqual(["BreadcrumbList"]);
    }
  });

  it("stays in its byte budget with 40 jobs: 30 KB raw, 6.5 KB gzip", async () => {
    for (const locale of ENABLED_LOCALES) {
      const { html } = await facetPage(locale, "engineering");
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(30 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(6.5 * 1024);
    }
  });

  it("points to all startup jobs under a few, and keeps an empty one out of search", async () => {
    const few = copy(FACETS.engineering!.slice);
    few.total = 3;
    few.jobs = few.jobs.slice(0, 3);
    const fewPage = await facetPage("en", "engineering", few);
    expect(fewPage.html).toContain(
      "<p class=fe>Only a few jobs match right now. New ones come in every day. <a href=/startup-jobs>See all startup jobs</a>",
    );
    const empty: StartupSlice = {
      ...few,
      total: 0,
      jobs: [],
      companies: [],
      families: [],
      cities: [],
    };
    const page = await facetPage("en", "engineering", empty);
    expect(page).toMatchObject({ status: 200, noindex: true });
    expect(page.html).toContain('<meta name=robots content="noindex, follow">');
    expect(page.html).toContain("<p class=u>");
    expect(page.html).not.toContain("class=sl");
  });

  it("names the analytics routes as the App Router did", () => {
    expect(startupJobsRoute("en")).toBe("/startup-jobs");
    expect(startupFacetRoute("es")).toBe("/[lang]/startup-jobs/[facet]");
  });
});

describe("the startup jobs routes' answers", () => {
  const reads = () => {
    const hub = vi.fn(async () => hubFor("engineering"));
    const slice = vi.fn(async () => FACETS.engineering!.slice);
    return { hub, slice };
  };

  it("render the hub and a facet in every published language", async () => {
    for (const segment of ["en", "es", "pt-br", "fr", "de"]) {
      const hub = await startupHubFor(segment, async () => HUB, TEST_ASSETS);
      expect(hub.status, segment).toBe(200);
      const read = reads();
      const facet = await startupFacetFor(segment, "engineering", read, TEST_ASSETS);
      expect(facet.status, segment).toBe(200);
      expect(read.slice).toHaveBeenCalledOnce();
    }
  });

  it("are noindex 404s for an unknown language or a slug that can't be one, without reading", async () => {
    for (const [segment, slug] of [
      ["xx", "engineering"],
      ["pt-BR", "engineering"],
      ["en", "Not A Slug"],
    ]) {
      const read = reads();
      const page = await startupFacetFor(segment!, slug!, read, TEST_ASSETS);
      expect(page.status, `${segment}/${slug}`).toBe(404);
      expect(page.html).toContain('<meta name=robots content="noindex, follow">');
      expect(read.hub).not.toHaveBeenCalled();
    }
    const hubRead = vi.fn(async () => HUB);
    expect((await startupHubFor("xx", hubRead, TEST_ASSETS)).status).toBe(404);
    expect(hubRead).not.toHaveBeenCalled();
  });

  it("are 404s in a language that doesn't publish them, without reading", async () => {
    const published = vi
      .spyOn(publish, "isPublished")
      .mockImplementation(async (locale) => locale !== "fr");
    try {
      const read = reads();
      const page = await startupFacetFor("fr", "engineering", read, TEST_ASSETS);
      expect(page.status).toBe(404);
      expect(page.html).toMatch(/<html lang=fr>/);
      expect(read.hub).not.toHaveBeenCalled();
      expect((await startupHubFor("fr", read.hub, TEST_ASSETS)).status).toBe(404);
    } finally {
      published.mockRestore();
    }
  });

  it("are a 404 for a facet the day's hub doesn't list, and a page for any role family", async () => {
    const read = reads();
    const nowhere = await startupFacetFor("de", "nowhere", read, TEST_ASSETS);
    expect(nowhere.status).toBe(404);
    expect(nowhere.html).toMatch(/<html lang=de>/);
    expect(read.slice).not.toHaveBeenCalled();
    expect((await startupFacetFor("en", "legal", reads(), TEST_ASSETS)).status).toBe(200);
  });

  it("throw when a read fails, so ISR keeps the last good page", async () => {
    const down = async (): Promise<never> => {
      throw new Error("the read failed");
    };
    await expect(startupHubFor("en", down, TEST_ASSETS)).rejects.toThrow("the read failed");
    await expect(
      startupFacetFor("en", "engineering", { hub: down, slice: down }, TEST_ASSETS),
    ).rejects.toThrow("the read failed");
    await expect(
      startupFacetFor("en", "engineering", { hub: async () => HUB, slice: down }, TEST_ASSETS),
    ).rejects.toThrow("the read failed");
  });
});

describe("links into the startup jobs pages", () => {
  it("are plain <a> (lean paths) in every language, the hub and each facet", () => {
    for (const href of [
      "/startup-jobs",
      "/de/startup-jobs",
      "/startup-jobs/engineering",
      "/es/startup-jobs/yc?ref=x",
    ])
      expect(isLeanPath(href), href).toBe(true);
    expect(isLeanPath("/startup-jobs/engineering/more")).toBe(false);
  });
});
