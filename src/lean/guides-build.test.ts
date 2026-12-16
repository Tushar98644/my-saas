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
import live from "./fixtures/live-guides.json";
import { writeGuidePages } from "./guides-build";
import { GUIDE_ROUTES, isLeanPath } from "./paths";
import { ORIGIN } from "./testing";
import { expectLikeLive, livePage, type LivePage } from "./testing-live";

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

// Saved from the live App Router pages on 2026-12-13: one page of each kind, in English and one other language.
const PAGES = live.pages as Record<string, LivePage>;

// The page's English address: "es /es/ats/workday" → "/ats/workday".
const unprefixed = (locale: string, address: string) =>
  locale === "en" ? address : address.slice(locale.length + 1);

describe("the lean guide pages (resume examples, blog, comparisons, ATS guides)", () => {
  it("print the live page's head, words and links, in English and another language", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "lean-guides-"));
    dirs.push(dir);
    const wanted = new Set(
      Object.keys(PAGES).map((key) => {
        const { locale, path: address } = livePage(key);
        return `${locale} ${unprefixed(locale, address)}`;
      }),
    );
    const pages = await writeGuidePages(dir, TEST_ASSETS, async (locale, address) =>
      wanted.has(`${localeSegment(locale)} ${address}`),
    );
    expect(pages).toHaveLength(wanted.size);
    for (const [key, page] of Object.entries(PAGES)) {
      const { locale, path: address } = livePage(key);
      const file = `_l/p/${locale}${unprefixed(locale, address)}.html`;
      expect(pages.map((one) => one.file)).toContain(file);
      const html = await readFile(path.join(dir, file), "utf8");
      // ATS guides link their companies list, added on 2026-12-15.
      expectLikeLive(html, page, key, (path) =>
        /^(?:\/[a-z-]+)?\/companies\/ats\/[a-z]+$/.test(path),
      );
      expect(html, key).not.toContain("__next_f");
      expect(html, key).not.toMatch(/"@type":"(?:FAQPage|ItemList)"/);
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
