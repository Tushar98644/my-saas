import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import { resetEnvForTests } from "@/lib/env";
import type { DirectoryCompany, SystemCompanies } from "@/features/jobs/lib/feed/company-directory";
import { TEST_ASSETS } from "../assets";
import { ORIGIN } from "../testing";
import {
  letterPageFor,
  letterRoute,
  renderLetter,
  renderSystemCompanies,
  systemCompaniesFor,
} from "./company-directory";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// About 4,760 companies over 27 letters is 180 a letter on average; 600 leaves room for the biggest.
const MANY: DirectoryCompany[] = Array.from({ length: 600 }, (_, index) => ({
  slug: `sample-company-${index}`,
  name: `Sample Company ${index} Holdings`,
  jobs: 1 + (index % 40),
}));

describe("the A to Z directory page", () => {
  it("stays in its byte budget with 600 long names: 70 KB raw, 12 KB gzip", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderLetter(locale, "s", MANY, TEST_ASSETS);
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(70 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(12 * 1024);
    }
  });

  it("prints the same bytes for the same list, with every letter linked and its own marked", async () => {
    const html = await renderLetter("en", "s", MANY, TEST_ASSETS);
    expect(await renderLetter("en", "s", structuredClone(MANY), TEST_ASSETS)).toBe(html);
    expect(html.match(/<a href=\/companies\/a-z\/[a-z0-9-]+>/g)).toHaveLength(26);
    expect(html).toContain("<b aria-current=page>S</b>");
    expect(html).toContain("<a href=/companies/a-z/0-9>0–9</a>");
    expect(html).toContain("<h1>Companies starting with S</h1>");
    expect(html).toMatch(/<body class=site-v2 data-r="\/companies\/a-z\/\[letter\]">/);
    expect(letterRoute("de")).toBe("/[lang]/companies/a-z/[letter]");
    expect(html).not.toMatch(/<meta name=robots/);
  });

  it("answers an unknown language or letter with a 404, before any read", async () => {
    const read = vi.fn(async () => MANY);
    for (const [segment, letter] of [
      ["xx", "a"],
      ["en", "aa"],
      ["en", "-"],
      ["de", "Z"],
    ] as const) {
      const page = await letterPageFor(segment, letter, read, TEST_ASSETS);
      expect(page.status, `${segment} ${letter}`).toBe(404);
      expect(page.noindex).toBe(true);
    }
    expect(read).not.toHaveBeenCalled();
    const empty = await letterPageFor("fr", "x", async () => [], TEST_ASSETS);
    expect(empty).toMatchObject({ status: 200, noindex: true });
    expect(empty.html).toContain('<meta name=robots content="noindex, follow">');
  });
});

describe("a hiring system's companies", () => {
  const LIST: SystemCompanies = { companies: MANY.slice(0, 200), total: 1_234 };

  it("says it shows the biggest of them, links its guide, and stays in its budget", async () => {
    const html = await renderSystemCompanies("en", "workday", LIST, TEST_ASSETS);
    expect(html).toContain("<title>Companies that hire with Workday · Otto Sensei</title>");
    expect(html).toContain("1,234 companies take applications through Workday");
    expect(html).toContain("The 200 with the most open jobs.");
    expect(html).toContain("<a href=/ats/workday>How Workday reads your resume</a>");
    for (const locale of ENABLED_LOCALES) {
      const page = await renderSystemCompanies(locale, "workday", LIST, TEST_ASSETS);
      expect(Buffer.byteLength(page), locale).toBeLessThanOrEqual(30 * 1024);
    }
  });

  it("answers a system with no list with a 404, before any read", async () => {
    const read = vi.fn(async () => LIST);
    for (const system of ["himalayas", "taleo", "Workday"])
      expect((await systemCompaniesFor("en", system, read, TEST_ASSETS)).status, system).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });
});
