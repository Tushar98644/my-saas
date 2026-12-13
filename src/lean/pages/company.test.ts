import { gzipSync } from "node:zlib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer, PAGE_KEYS } from "@/i18n/pages";
import * as publish from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-company.json";
import { isLeanPath } from "../paths";
import { decode, DROPPED, headTags, ORIGIN, siteLinks, visibleText, words } from "../testing";
import { companyPageFor, companyRoute, renderCompany, type CompanyReader } from "./company";
import { JobRows } from "./job-rows";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// PwC's row as the saved live pages (en and de, 2026-12-13) showed it.
const ROW = live.row as CompanyPageData;
const copy = (row: CompanyPageData): CompanyPageData => JSON.parse(JSON.stringify(row));
const render = (locale: Locale, row: CompanyPageData = ROW) =>
  renderCompany(locale, row, TEST_ASSETS);
const reader = (row: CompanyPageData | null = ROW) =>
  vi.fn<CompanyReader>(async (slug) => (row && slug === row.slug ? row : null));

describe("a lean company page", () => {
  it("prints the live page's head tags, less the ones the App Router dropped", async () => {
    for (const locale of ["en", "de"] as const) {
      const expected = live[locale].head.filter(([name]) => !DROPPED.has(name ?? ""));
      const html = await render(locale);
      expect(headTags(html).sort(), locale).toEqual(expected.sort());
      expect(html, locale).not.toContain('"ItemList"');
      expect(html, locale).not.toContain("__next_f");
      expect(html, locale).not.toMatch(/<meta name=robots/);
      const types = [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
        ([, data]) => (JSON.parse(data!) as { "@type": string })["@type"],
      );
      expect(types, locale).toEqual(["BreadcrumbList", "Organization"]);
    }
  });

  it("keeps every visible word of the live page (the menu button's hidden label is its aria-label now)", async () => {
    for (const locale of ["en", "de"] as const) {
      const html = await render(locale);
      const labels = [...html.matchAll(/<button aria-label="?([^">]+)/g)].map(([, label]) => label);
      const lean = words(`${visibleText(html)} ${labels.join(" ")}`);
      const missing = [...words(live[locale].text)].filter((word) => !lean.has(word));
      expect(missing, locale).toEqual([]);
    }
  });

  it("lists the 20 jobs in the row's order, each a followed new-tab link described by one note", async () => {
    const html = await render("en");
    const titles = [
      ...html.matchAll(/<a href=\S+ target=_blank rel=noopener aria-describedby=nt>([^<]*)<\/a>/g),
    ];
    expect(titles.map(([, title]) => decode(title!))).toEqual(
      ROW.detail.jobs.map((job) => job.title),
    );
    expect(
      html.match(/<p id=nt hidden>\(opens the original post in a new tab\)<\/p>/g),
    ).toHaveLength(1);
    expect(html).toContain("<p>Kuala Lumpur</p><p>Posted Dec 9, 2026 · via Workday</p>");
    expect(html).not.toContain("nofollow");
    expect(html).toMatch(/<body class=site-v2 data-r="\/companies\/\[slug\]">/);
    expect(await render("de")).toMatch(/<html lang=de>.*data-r="\/\[lang\]\/companies\/\[slug\]"/s);
  });

  it("prints the same bytes for the same row, so an unchanged company never rewrites its cache entry", async () => {
    for (const locale of ENABLED_LOCALES) {
      const first = await render(locale);
      expect(await render(locale, copy(ROW)), locale).toBe(first);
    }
  });

  it("stays in its byte budget with 20 jobs: English 14 KB, the other languages 15 KB", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      const raw = Buffer.byteLength(html);
      expect(raw, locale).toBeLessThanOrEqual(locale === "en" ? 14 * 1024 : 15 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(4.5 * 1024);
    }
  });

  it("keeps a company with no jobs out of search, and says it has none", async () => {
    const empty = copy(ROW);
    empty.jobs = 0;
    empty.detail = { jobs: [], families: [], cities: [] };
    const html = await render("en", empty);
    expect(html).toContain('<meta name=robots content="noindex, follow">');
    expect(html).toContain("No open jobs right now. New ones come in every day.");
    expect(html).not.toContain("class=jb");
    // The careers link still opens a new tab, so its note stays.
    expect(html).toContain("<p id=nt hidden>");
    const page = await companyPageFor("en", "pwc", reader(empty), TEST_ASSETS);
    expect(page).toMatchObject({ status: 200, noindex: true });
  });

  it("links only to pages that exist, in every language", async () => {
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ...ENABLED_LOCALES.map((locale) => localizedPath(locale, "/ats/workday")),
      // The language picker: this page in each language.
      ...ENABLED_LOCALES.map((locale) => localizedPath(locale, "/companies/pwc")),
      ROUTES.studio,
    ]);
    for (const locale of ENABLED_LOCALES) {
      const page = new URL(localizedPath(locale, "/companies/pwc"), ORIGIN);
      const html = await render(locale);
      const broken = siteLinks(html, page)
        .map((url) => url.pathname)
        .filter((path) => !app.has(path) && path !== page.pathname);
      expect(broken, locale).toEqual([]);
    }
  });
});

describe("the company route's answer", () => {
  it("renders a known company in a published language", async () => {
    for (const segment of ["en", "es", "pt-br", "fr", "de"]) {
      const read = reader();
      const page = await companyPageFor(segment, "pwc", read, TEST_ASSETS);
      expect(page.status, segment).toBe(200);
      expect(page.noindex, segment).toBe(false);
      expect(read).toHaveBeenCalledWith("pwc");
    }
  });

  it("is a noindex 404 for an unknown language or a slug that can't be one, without reading the database", async () => {
    for (const [segment, slug] of [
      ["xx", "pwc"],
      ["pt-BR", "pwc"],
      ["en", "Not A Slug"],
      ["de", "a".repeat(81)],
    ]) {
      const read = reader();
      const page = await companyPageFor(segment!, slug!, read, TEST_ASSETS);
      expect(page.status, `${segment}/${slug}`).toBe(404);
      expect(page.noindex).toBe(true);
      expect(page.html).toContain('<meta name=robots content="noindex, follow">');
      expect(page.html).not.toContain("rel=canonical");
      expect(read).not.toHaveBeenCalled();
    }
    const bad = await companyPageFor("xx", "pwc", reader(), TEST_ASSETS);
    expect(bad.html).toMatch(/<html lang=en>.*Page not found/s);
  });

  it("is a 404 in a language that doesn't publish company pages, without reading the database", async () => {
    const published = vi
      .spyOn(publish, "isPublished")
      .mockImplementation(async (locale) => locale !== "fr");
    try {
      const read = reader();
      const page = await companyPageFor("fr", "pwc", read, TEST_ASSETS);
      expect(page.status).toBe(404);
      expect(page.html).toMatch(/<html lang=fr>/);
      expect(read).not.toHaveBeenCalled();
      expect((await companyPageFor("de", "pwc", read, TEST_ASSETS)).status).toBe(200);
    } finally {
      published.mockRestore();
    }
  });

  it("is a 404 in the page's language for a slug no company has", async () => {
    const page = await companyPageFor("de", "no-such-company", reader(), TEST_ASSETS);
    expect(page.status).toBe(404);
    const site = await loadMessages("de", "site");
    expect(page.html).toContain(site.notFound.title);
    expect(page.html).toContain(TEST_ASSETS.otto.worried);
  });

  it("throws when the read fails, so ISR keeps the last good page", async () => {
    const read = vi.fn<CompanyReader>(async () => {
      throw new Error("the read failed");
    });
    await expect(companyPageFor("en", "pwc", read, TEST_ASSETS)).rejects.toThrow("the read failed");
  });

  it("names the analytics route as the App Router did", () => {
    expect(companyRoute("en")).toBe("/companies/[slug]");
    expect(companyRoute("es")).toBe("/[lang]/companies/[slug]");
  });
});

describe("links into company pages", () => {
  it("are plain <a>, never next/link, in every language", () => {
    for (const href of [
      "/companies/pwc",
      "/de/companies/pwc",
      "/companies/pwc?ref=x",
      "/en/companies/pwc/",
    ]) {
      expect(isLeanPath(href), href).toBe(true);
      const html = renderToStaticMarkup(createElement(IntentLink, { href }, "x"));
      expect(html, href).toBe(`<a href="${href}">x</a>`);
    }
    // The companies hub is lean too (startup-jobs.test.ts); a deeper address is not a page.
    expect(isLeanPath("/companies/pwc/jobs")).toBe(false);
  });

  it("from a job row on a list of many companies, with the company named and its YC batch", async () => {
    const t = await loadMessages("es", "jobPages");
    const href = localizer("es", await publish.publishedPages("es"));
    const job = { ...ROW.detail.jobs[0]!, remote: true, yc: "W24", location: "Madrid" };
    const html = JobRows({ jobs: [job], t, format: formatFor("es"), href }).value;
    expect(html).toContain(
      `<p class=jm><a href=/es/companies/pwc>PwC</a><span aria-hidden=true>·</span><span title=Madrid>Madrid</span><span aria-hidden=true>·</span><span>${t.card.remote}</span><b>YC W24</b></p>`,
    );
  });
});
