import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { KEPT_PAGE_BYTES, storedBytes } from "@/features/jobs/lib/companies/public-cache";
import { dataCache } from "@/features/jobs/lib/companies/public-cache-testing";
import type { StartupSlice } from "@/features/jobs/lib/companies/public-pages";
import { facetKey, startupFacets } from "@/features/jobs/lib/companies/public-pages-load";
import { TEST_ASSETS } from "@/lean/assets";
import startups from "@/lean/fixtures/startup-jobs.json";
import { startupFacetFor } from "./startup-jobs";
import { startupFacetPage } from "./startup-kept";

const HUB = startups.hub as unknown as StartupSlice;
const SLICE = startups.facets.remote.slice as unknown as StartupSlice;
const day = vi.hoisted(() => ({ hub: vi.fn(), slice: vi.fn() }));

vi.mock("next/cache", () => import("@/features/jobs/lib/companies/public-cache-testing"));
vi.mock("@/content/kept", () => import("@/content/kept-all"));
vi.mock("@/features/jobs/lib/files/read", () => ({
  newestVersion: async () => "run-1",
  keptPublicFile: async () => null,
}));
vi.mock("@/features/jobs/lib/companies/public-pages-load", async (original) => ({
  ...(await original<typeof import("@/features/jobs/lib/companies/public-pages-load")>()),
  loadStartupHub: day.hub,
  loadStartupSlice: day.slice,
}));

const FACETS = startupFacets(HUB);
const CITY = FACETS.find((facet) => facet.kind === "city")!.slug;
const reads = { hub: async () => HUB, slice: async () => SLICE };
const fresh = (lang: string, slug: string, assets = TEST_ASSETS) =>
  startupFacetFor(lang, slug, reads, assets);

const IMPORT = /^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;
// What a file loads before it runs: its imports and theirs, without those made on request.
function loadedWith(entry: string): string[] {
  const seen = new Set([path.resolve(entry)]);
  for (const file of seen) {
    if (!/\.tsx?$/.test(file)) continue;
    for (const [, name = ""] of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const base = name.startsWith("@/")
        ? path.resolve("src", name.slice(2))
        : name.startsWith(".") && path.resolve(path.dirname(file), name);
      const found =
        base &&
        ["", ".ts", ".tsx", "/index.ts"]
          .map((end) => base + end)
          .find((at) => existsSync(at) && statSync(at).isFile());
      if (found) seen.add(found);
    }
  }
  return [...seen].map((file) => path.relative(process.cwd(), file));
}

beforeEach(() => {
  dataCache.forget();
  day.hub.mockReset().mockResolvedValue(HUB);
  day.slice.mockReset().mockResolvedValue(SLICE);
  vi.stubEnv("LEAN_ASSETS", JSON.stringify(TEST_ASSETS));
  vi.stubEnv("JOBS_FROM_FILES", "1");
});
afterEach(() => vi.unstubAllEnvs());

describe("a startup jobs page of one kind of work or one city", () => {
  it("is built once a day and is then the same answer, byte for byte, from one read", async () => {
    const first = await startupFacetPage("en", "engineering");
    expect(first).toEqual(await fresh("en", "engineering"));
    expect(day.slice).toHaveBeenCalledWith(facetKey(FACETS.find((f) => f.slug === "engineering")!));
    day.hub.mockClear();
    day.slice.mockClear();
    dataCache.count();
    expect(await startupFacetPage("en", "engineering")).toEqual(first);
    expect([day.hub.mock.calls.length, day.slice.mock.calls.length]).toEqual([0, 0]);
    expect(dataCache).toMatchObject({ found: ["startup-page"], empty: [], written: [] });
  });

  it("reads a kept city page with two reads, as a page built on request did", async () => {
    expect(await startupFacetPage("de", CITY)).toEqual(await fresh("de", CITY));
    dataCache.count();
    day.hub.mockClear();
    expect((await startupFacetPage("de", CITY)).status).toBe(200);
    expect(dataCache).toMatchObject({ found: ["startup-facets", "startup-page"], written: [] });
    expect(day.hub).not.toHaveBeenCalled();
  });

  it("checks the name and the language first: what is no page is a 404 that is never kept", async () => {
    for (const [lang, slug] of [
      ["en", "made-up-name"],
      ["en", "Not A Name"],
      ["xx", "engineering"],
    ] as const) {
      const missing = await startupFacetPage(lang, slug);
      expect(missing).toEqual(await fresh(lang, slug));
      expect(missing.status).toBe(404);
    }
    expect([...dataCache.empty, ...dataCache.written, ...dataCache.found]).not.toContain(
      "startup-page",
    );
    expect(dataCache.written).toEqual(["startup-facets"]);
  });

  it("writes one item for a page, however often it is asked for", async () => {
    for (let asked = 0; asked < 3; asked++)
      for (const slug of ["engineering", "remote", "yc", CITY]) await startupFacetPage("fr", slug);
    expect(dataCache.written.filter((name) => name === "startup-page")).toHaveLength(4);
    expect(dataCache.written.filter((name) => name === "startup-facets")).toHaveLength(1);
  });

  it("keeps nothing without job files, where no run names the day: each answer is built", async () => {
    vi.stubEnv("JOBS_FROM_FILES", "");
    for (const slug of ["engineering", CITY, "made-up-name"])
      for (let asked = 0; asked < 2; asked++)
        expect(await startupFacetPage("en", slug)).toEqual(await fresh("en", slug));
    expect([...dataCache.empty, ...dataCache.found, ...dataCache.written]).toEqual([]);
    expect(day.slice).toHaveBeenCalledTimes(4);
  });

  it("never keeps a failed read", async () => {
    day.slice.mockResolvedValueOnce(null);
    await expect(startupFacetPage("en", "design")).rejects.toThrow("the read failed");
    day.hub.mockResolvedValueOnce(null);
    await expect(startupFacetPage("en", CITY)).rejects.toThrow("the read failed");
    expect(dataCache.written).toEqual([]);
    expect((await startupFacetPage("en", "design")).status).toBe(200);
  });

  it("is built again by a build with other files, never served with the older build's", async () => {
    const before = await startupFacetPage("en", "remote");
    expect(before.html).toContain(TEST_ASSETS.css);
    const next = { ...TEST_ASSETS, css: "/_l/a/s.11111111.css", js: "/_l/a/a.11111111.js" };
    vi.stubEnv("LEAN_ASSETS", JSON.stringify(next));
    const after = await startupFacetPage("en", "remote");
    expect(after).toEqual(await fresh("en", "remote", next));
    expect(after.html).not.toContain(TEST_ASSETS.css);
    expect(after.html).not.toContain(TEST_ASSETS.js);
    vi.stubEnv("LEAN_ASSETS", "");
    await expect(startupFacetPage("en", "remote")).rejects.toThrow("lean assets missing");
  });

  it("is built again by a build with other pictures, never served with the older build's", async () => {
    vi.stubEnv("PICTURES_URL", "https://files.example/_next/pictures/111111111111");
    const before = await startupFacetPage("en", "remote");
    expect(before.html).toContain("/pictures/111111111111/brand/icon.svg");
    vi.stubEnv("PICTURES_URL", "https://files.example/_next/pictures/222222222222");
    const after = await startupFacetPage("en", "remote");
    expect(after).toEqual(await fresh("en", "remote"));
    expect(after.html).not.toContain("111111111111");
    expect(dataCache.written.filter((name) => name === "startup-page")).toHaveLength(2);
  });

  it("is built again by each release, whose words may differ while its files keep their names", async () => {
    vi.stubEnv("VERCEL_DEPLOYMENT_ID", "dpl_one");
    await startupFacetPage("en", "remote");
    await startupFacetPage("en", "remote");
    expect(dataCache.written.filter((name) => name === "startup-page")).toHaveLength(1);
    vi.stubEnv("VERCEL_DEPLOYMENT_ID", "dpl_two");
    expect(await startupFacetPage("en", "remote")).toEqual(await fresh("en", "remote"));
    expect(dataCache.written.filter((name) => name === "startup-page")).toHaveLength(2);
  });

  it("loads neither the renderer nor the table of cities to answer with a kept page", () => {
    const loaded = loadedWith("src/app/[lang]/(marketing)/startup-jobs/[facet]/route.ts");
    expect(loaded).toContain("src/lean/pages/startup-kept.ts");
    expect(loaded).toContain("src/i18n/publish.ts");
    expect(
      loaded.filter((file) =>
        /^src\/(?:lean\/(?:pages\/(?:startup-jobs|page)\.tsx|head|shell)|db\/|data\/(?:places\/cities|job-titles\/)|features\/jobs\/lib\/(?:geo|companies\/public-pages))/.test(
          file,
        ),
      ),
    ).toEqual([]);
  });

  it("stays far below the cache's limit for one item, in every language", async () => {
    const sizes: number[] = [];
    for (const locale of ENABLED_LOCALES)
      for (const slug of ["engineering", "remote", "yc", CITY])
        sizes.push(storedBytes(await startupFacetPage(localeSegment(locale), slug)));
    expect(sizes).toHaveLength(ENABLED_LOCALES.length * 4);
    expect(Math.max(...sizes)).toBeLessThan(64_000);
    expect(Math.max(...dataCache.bytes("startup-page"))).toBeLessThan(KEPT_PAGE_BYTES / 20);
  });
});
