import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KEPT_PAGE_BYTES, keptPages, storedBytes, type PageAnswer } from "./public-cache";
import { dataCache } from "./public-cache-testing";

vi.mock("next/cache", () => import("./public-cache-testing"));
vi.mock("@/features/jobs/lib/files/read", () => ({ newestVersion: async () => "run-1" }));

const OLD = '{"css":"/_l/a/s.11111111.css"}';
const NEW = '{"css":"/_l/a/s.22222222.css"}';
type Render = (lang: string) => Promise<PageAnswer>;
const page = (html: string, status: 200 | 404 = 200): PageAnswer => ({
  status,
  html,
  noindex: status === 404,
});

beforeEach(() => {
  dataCache.forget();
  vi.stubEnv("JOBS_FROM_FILES", "1");
});
afterEach(() => vi.unstubAllEnvs());

describe("a kept page", () => {
  it("is built once for its address and read from then on", async () => {
    const render = vi.fn(async (lang: string, name: string) => page(`<p>${lang}/${name}</p>`));
    const kept = keptPages("test-page", render);
    const first = await kept(OLD, "en", "design");
    expect(await kept(OLD, "en", "design")).toEqual(first);
    expect(await kept(OLD, "de", "design")).toEqual(page("<p>de/design</p>"));
    expect(render).toHaveBeenCalledTimes(2);
    expect(dataCache.written).toEqual(["test-page", "test-page"]);
    expect(dataCache.found).toEqual(["test-page"]);
  });

  it("never points at the files of an older build", async () => {
    const built = { css: "/_l/a/s.11111111.css" };
    const render: Render = async () => page(`<link href="${built.css}">`);
    const kept = keptPages("test-page", render);
    expect((await kept(OLD, "en")).html).toContain("s.11111111.css");
    built.css = "/_l/a/s.22222222.css";
    const next = await kept(NEW, "en");
    expect(next.html).toContain("s.22222222.css");
    expect(next.html).not.toContain("s.11111111.css");
    expect((await kept(OLD, "en")).html).toContain("s.11111111.css");
  });

  it("is never a 404 or a failed read", async () => {
    const render = vi
      .fn<Render>()
      .mockResolvedValueOnce(page("<p>gone</p>", 404))
      .mockRejectedValueOnce(new Error("the read failed"))
      .mockResolvedValue(page("<p>back</p>"));
    const kept = keptPages("test-page", render);
    expect(await kept(OLD, "en")).toEqual(page("<p>gone</p>", 404));
    await expect(kept(OLD, "en")).rejects.toThrow("the read failed");
    expect(dataCache.written).toEqual([]);
    expect(await kept(OLD, "en")).toEqual(page("<p>back</p>"));
    expect(dataCache.written).toEqual(["test-page"]);
  });

  it("is not kept without a run that names the day, where it would be yesterday's for a day", async () => {
    vi.stubEnv("JOBS_FROM_FILES", "");
    const render = vi
      .fn<Render>()
      .mockResolvedValueOnce(page("<p>gone</p>", 404))
      .mockResolvedValue(page("<p>today</p>"));
    const kept = keptPages("test-page", render);
    expect(await kept(OLD, "en")).toEqual(page("<p>gone</p>", 404));
    expect(await kept(OLD, "en")).toEqual(page("<p>today</p>"));
    expect(await kept(OLD, "en")).toEqual(page("<p>today</p>"));
    expect(render).toHaveBeenCalledTimes(3);
    expect([...dataCache.empty, ...dataCache.found, ...dataCache.written]).toEqual([]);
  });

  it("is not kept while developing, where it would hide a change to the page", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const render = vi.fn<Render>(async () => page("<p>draft</p>"));
    const kept = keptPages("test-page", render);
    expect(await kept(OLD, "en")).toEqual(await kept(OLD, "en"));
    expect(render).toHaveBeenCalledTimes(2);
    expect(dataCache.empty).toEqual([]);
  });

  it("is never one that could pass the cache's limit for an item", async () => {
    const large = page(`<p>${'"'.repeat(KEPT_PAGE_BYTES / 4)}</p>`);
    expect(large.html.length).toBeLessThan(KEPT_PAGE_BYTES / 3);
    expect(storedBytes(large)).toBeGreaterThan(KEPT_PAGE_BYTES);
    const render: Render = async () => large;
    const kept = keptPages("test-page", render);
    expect(await kept(OLD, "en")).toEqual(large);
    expect(await kept(OLD, "en")).toEqual(large);
    expect(dataCache.written).toEqual([]);
    expect(KEPT_PAGE_BYTES).toBeLessThanOrEqual(1_500_000);
  });
});
