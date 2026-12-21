import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { localeSegment, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { isPublished } from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import { TEST_ASSETS } from "./assets";
import { writeGuidePages } from "./guides-build";
import { GUIDE_ROUTES, isLeanPath } from "./paths";
import { ORIGIN } from "./testing";

const dirs: string[] = [];
beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(async () => {
  vi.unstubAllEnvs();
  resetEnvForTests();
  for (const dir of dirs) await rm(dir, { recursive: true, force: true });
});

// One page of each kind, in English and one other language: the language's folder and the page's English address.
const PAGES = [
  ["en", "/resume-examples"],
  ["en", "/resume-examples/software-engineer"],
  ["es", "/resume-examples/software-engineer"],
  ["en", "/blog"],
  ["en", "/blog/can-ats-read-pdf"],
  ["en", "/compare"],
  ["en", "/compare/jobscan"],
  ["de", "/compare/jobscan"],
  ["en", "/ats"],
  ["en", "/ats/greenhouse"],
  ["fr", "/ats/greenhouse"],
  ["pt-br", "/ats/ashby"],
] as const;

describe("the lean guide pages (resume examples, blog, comparisons, ATS guides)", () => {
  it("are written to their own files, with no App Router data, in English and another language", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "lean-guides-"));
    dirs.push(dir);
    const wanted = new Set(PAGES.map(([locale, address]) => `${locale} ${address}`));
    const pages = await writeGuidePages(dir, TEST_ASSETS, async (locale, address) =>
      wanted.has(`${localeSegment(locale)} ${address}`),
    );
    expect(pages).toHaveLength(wanted.size);
    for (const [locale, address] of PAGES) {
      const file = `_l/p/${locale}${address}.html`;
      expect(pages.map((one) => one.file)).toContain(file);
      const html = await readFile(path.join(dir, file), "utf8");
      expect(html, file).not.toContain("__next_f");
      expect(html, file).not.toMatch(/"@type":"(?:FAQPage|ItemList)"/);
    }
  });

  it("has a file for every guide address in the sitemap, in every language, and no other", async () => {
    const seen: { locale: Locale; path: string }[] = [];
    // Nothing is published, so nothing renders: the build only names what it would write.
    await writeGuidePages("/nowhere", TEST_ASSETS, async (locale, address) => {
      seen.push({ locale, path: address });
      return false;
    });
    const published: string[] = [];
    for (const { locale, path: address } of seen) {
      expect(isLeanPath(address), address).toBe(true);
      if (await isPublished(locale, address))
        published.push(`${ORIGIN}${localizedPath(locale, address)}`);
    }
    const guide = (url: string) =>
      GUIDE_ROUTES.some((route) =>
        new RegExp(`^${ORIGIN}(?:/(?:es|pt-br|fr|de))?${route}(?:/|$)`).test(url),
      );
    const listed = new Set<string>();
    for (const entry of await sitemap()) {
      for (const url of [entry.url, ...Object.values(entry.alternates?.languages ?? {})]) {
        if (typeof url === "string" && guide(url) && !url.endsWith(".xml")) listed.add(url);
      }
    }
    expect([...new Set(published)].sort()).toEqual([...listed].sort());
    // 50 examples, 14 comparisons and 13 guides with their hubs in 5 languages; the blog where translated.
    expect(published.length).toBeGreaterThan(400);
  });
});
