import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_ASSETS } from "@/lean/assets";
import companyRow from "@/lean/fixtures/company.json";
import { LIVE_SCRIPT } from "@/lean/paths";
import { resetEnvForTests } from "@/lib/env";
import { decodeJson, encodeJson } from "@/features/jobs/lib/feed/company-page-files";
import type { CompanyPageData } from "@/features/jobs/lib/feed/company-pages";
import { exportCompanyHtml, MANIFEST, pageFile, type Manifest } from "./company-html";
import { LIVE_PAGES } from "./layout";
import { localSink } from "./sink";

// The real kept list (src/content/kept.ts): "3m" is on it in German, Spanish and Portuguese.
const ROW = companyRow as CompanyPageData;
const company = (slug: string, jobs: number, related: string[] = []): CompanyPageData => ({
  ...ROW,
  slug,
  name: slug,
  jobs,
  related: related.map((other) => ({ slug: other, name: other, jobs: 9 })),
});

describe("company pages worth having", () => {
  let dir = "";
  const run = (companies: CompanyPageData[], limit?: number) =>
    readFile(path.join(dir, "private", MANIFEST))
      .catch(() => null)
      .then((previous) =>
        exportCompanyHtml(localSink(dir), {
          companies: new Map(companies.map((row) => [row.slug, row])),
          assets: TEST_ASSETS,
          previous,
          publicDir: path.join(dir, "site"),
          alerts: false,
          limit,
        }),
      );
  const page = (key: string) =>
    readFile(path.join(dir, "public", pageFile(key)), "utf8").catch(() => null);
  const listed = async () =>
    decodeJson<string[]>(await readFile(path.join(dir, "private", LIVE_PAGES)));

  beforeAll(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.ottosensei.com");
    resetEnvForTests();
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "otto-kept-"));
    await mkdir(path.join(dir, "site/_l/a"), { recursive: true });
    await writeFile(path.join(dir, "site", LIVE_SCRIPT), "0");
    return () => rm(dir, { recursive: true, force: true });
  });

  it("writes English for five jobs or a kept company, and only the translations that are kept", async () => {
    const stats = await run([company("big-co", 5), company("small-co", 4), company("3m", 1)]);
    expect(stats).toMatchObject({ companies: 3, on: 2, pages: 5, written: 5 });
    expect(await listed()).toEqual(["3m", "big-co"]);
    expect(await page("en/big-co")).not.toContain("/de/companies/big-co");
    expect(await page("de/3m")).toContain("https://www.ottosensei.com/es/companies/3m");
    expect(await page("fr/3m")).toBeNull();
    expect(await page("en/small-co")).toBeNull();
  });

  it("links only to companies that have a page", async () => {
    await run([
      company("big-co", 9, ["other-co", "small-co"]),
      company("other-co", 9),
      company("small-co", 1),
    ]);
    const html = await page("en/big-co");
    expect(html).toContain("/companies/other-co");
    expect(html).not.toContain("small-co");
  });

  it("sends an address that lost its page on: a translation to English, a small company to the board", async () => {
    await run([company("big-co", 9), company("tiny-co", 9), company("gone-co", 9)]);
    // As a run from before the kept list left it: every page in every language, and no list of those that are up.
    const file = path.join(dir, "private", MANIFEST);
    const before = decodeJson<Manifest>(await readFile(file));
    delete before.on;
    for (const slug of ["big-co", "tiny-co"]) before.pages[`es/${slug}`] = ["old", 1];
    await writeFile(file, encodeJson(before));

    const stats = await run([company("big-co", 9), company("tiny-co", 2)]);
    expect(stats).toMatchObject({ on: 1, pages: 1, written: 4, waiting: 0 });
    expect(await listed()).toEqual(["big-co"]);
    const moved = (await page("es/big-co"))!;
    expect(moved).toContain('content="0; url=https://www.ottosensei.com/companies/big-co"');
    expect(moved).toContain('rel="canonical" href="https://www.ottosensei.com/companies/big-co"');
    expect(await page("en/tiny-co")).toContain("url=https://www.ottosensei.com/company/tiny-co");
    expect(await page("es/tiny-co")).toContain("url=https://www.ottosensei.com/es/company/tiny-co");
    expect(await page("en/gone-co")).toContain("noindex");
    expect((await run([company("big-co", 9), company("tiny-co", 2)])).written).toBe(0);
  });

  it("lists a company only once its page is written", async () => {
    const two = [company("a-co", 9), company("b-co", 9)];
    expect(await run(two, 1)).toMatchObject({ on: 1, written: 1, waiting: 1 });
    expect(await listed()).toEqual(["a-co"]);
    await run(two, 1);
    expect(await listed()).toEqual(["a-co", "b-co"]);
    // One that came back from too few jobs waits for its page again.
    await run([company("a-co", 9), company("b-co", 1)]);
    expect(await listed()).toEqual(["a-co"]);
    await run([company("a-co", 99), company("b-co", 9), company("c-co", 9)], 1);
    expect(await listed()).toEqual(["a-co", "c-co"]);
  });
});
