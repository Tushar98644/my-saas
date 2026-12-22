import { afterEach, describe, expect, it, vi } from "vitest";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import { pacer, registerFetch } from "./ingest";
import { readGoogleCareers, readTrudvsem, type RegisterFetch } from "./registers";

vi.mock("node:dns", async (importOriginal) =>
  (await import("@/features/jobs/lib/posting/test-network")).dnsMock(await importOriginal()),
);
vi.mock(
  "@/features/jobs/lib/posting/transport",
  async () => (await import("@/features/jobs/lib/posting/test-network")).transportMock,
);

const NOW = Date.parse("2026-12-22T06:00:00Z");
const FILE = "https://opendata.trudvsem.ru/7710538364-vacancy/data-20261221T1.xml";

const vacancy = (n: number, day = "2026-12-20", region = "") =>
  `<vacancy typeof="JobPosting"><id>${n}</id><vacancyName>Швея №${n} «Ёж»</vacancyName>` +
  `<fullCompanyName>Фабрика</fullCompanyName><visibility>Видно всем</visibility>` +
  `<vacancyUrl>https://trudvsem.ru/vacancy/card/1/${n}</vacancyUrl>` +
  `<datePublished>${day}T10:00:00+0300</datePublished>` +
  `${region && `<stateRegionCode>${region}</stateRegionCode>`}</vacancy>\n`;
const fileOf = (records: string[]) =>
  Buffer.from(`<?xml version="1.0"?><vacancies>\n${records.join("")}</vacancies>`);

// The file in chunks of `size` bytes; `cut` says how many bytes a connection sends before it drops, if it does.
function fake(file: Buffer, size: number, cut: (from: number) => number | null = () => null) {
  const asked: number[] = [];
  const get = {
    bytes: async () => Buffer.from(`<source>${FILE}</source>`),
    range: async (_: URL, from: number) => {
      const start = from < 0 ? Math.max(0, file.length + from) : from;
      if (from >= 0) asked.push(from);
      const stop = from < 0 ? null : cut(from);
      return {
        size: file.length,
        body: (async function* () {
          for (let at = start; at < file.length; at += size) {
            if (stop !== null && at - start >= stop) throw new JobReadError("unreachable");
            yield file.subarray(at, at + size);
          }
        })(),
      };
    },
  } as unknown as RegisterFetch;
  return { get, asked };
}
const read = async (get: RegisterFetch, parts: number, deadline = Date.now() + 60_000) =>
  [...(await readTrudvsem(get, NOW, deadline, 0, parts)).values()].flat();
const titles = (jobs: { title: string }[]) => jobs.map((job) => job.title).sort();

describe("readTrudvsem", () => {
  const file = fileOf(Array.from({ length: 9 }, (_, i) => vacancy(i)));

  it("reads the same jobs wherever the ranges and chunks cut the file", async () => {
    const whole = titles(await read(fake(file, file.length).get, 1));
    expect(whole).toHaveLength(9);
    expect(whole[0]).toBe("Швея №0 «Ёж»");
    for (let parts = 2; parts <= 40; parts++)
      expect(titles(await read(fake(file, 7 + parts).get, parts)), `${parts} parts`).toEqual(whole);
  });

  it("carries on from the last whole record when a connection drops", async () => {
    let drops = 0;
    const { get, asked } = fake(file, 50, () => (drops++ < 3 ? 900 : null));
    expect(await read(get, 1)).toHaveLength(9);
    expect(asked).toHaveLength(4);
    expect(asked[1]).toBeGreaterThan(0);
    expect(asked).toEqual([...asked].sort((a, b) => a - b));
  });

  it("throws rather than give a short list", async () => {
    // Every connection drops, or ends early without an error.
    await expect(read(fake(file, 50, () => 100).get, 2)).rejects.toThrow(JobReadError);
    const { get } = fake(file, 50);
    const short: RegisterFetch = {
      ...get,
      range: async (url, from) => ({
        size: file.length,
        body: from < 0 ? (await get.range(url, from)).body : (async function* () {})(),
      }),
    };
    await expect(read(short, 2)).rejects.toMatchObject({ detail: "trudvsem_short" });
    // The register is still writing the file.
    await expect(read(fake(file.subarray(0, -20), 50).get, 2)).rejects.toMatchObject({
      detail: "trudvsem_unfinished",
    });
    await expect(read(get, 2, Date.now() - 1)).rejects.toMatchObject({ reason: "timeout" });
  });

  it("gives each region its own list, without Ukraine's occupied ones", async () => {
    const regions = ["7700000000000", "5000000000000", "7700000000000", "", "9300000000000"];
    const mixed = fileOf(regions.map((region, n) => vacancy(n, "2026-12-20", region)));
    const lists = await readTrudvsem(fake(mixed, 64).get, NOW, Date.now() + 60_000, 0, 3);
    const counts = [...lists].map(([region, jobs]) => [region, jobs.length]);
    expect(Object.fromEntries(counts)).toEqual({ "77": 2, "50": 1, "00": 1 });
  });

  it("keeps the last 90 days", async () => {
    const jobs = await read(fake(fileOf([vacancy(1), vacancy(2, "2026-09-01")]), 64).get, 2);
    expect(titles(jobs)).toEqual(["Швея №1 «Ёж»"]);
  });
});

describe("registerFetch", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks for the bytes from a place on, and refuses a host that sends the whole file", async () => {
    const answer = vi.fn<typeof fetch>(
      async () =>
        new Response("cdef", { status: 206, headers: { "content-range": "bytes 2-5/6" } }),
    );
    vi.stubGlobal("fetch", answer);
    const get = registerFetch(pacer({}, 0), Date.now() + 10_000);
    const { size, body } = await get.range(new URL(FILE), 2);
    let text = "";
    for await (const chunk of body) text += Buffer.from(chunk).toString();
    expect([size, text]).toEqual([6, "cdef"]);
    expect(answer.mock.calls[0]![1]?.headers).toMatchObject({ range: "bytes=2-" });
    answer.mockResolvedValue(new Response("abcdef"));
    await expect(get.range(new URL(FILE), 2)).rejects.toMatchObject({ detail: "no_range" });
  });

  it("says an XML feed's own type, which NHS Jobs asks for", async () => {
    const url = "https://register.example/jobs.xml";
    fakeNet.resolve("register.example", "93.184.216.34");
    fakeNet.route(url, ({ headers }) =>
      headers.accept?.includes("application/xml")
        ? { headers: { "content-type": "application/xml" }, body: "<a/>" }
        : { status: 403 },
    );
    const get = registerFetch(pacer({}, 0), Date.now() + 10_000);
    expect(await get.text(new URL(url), "xml")).toBe("<a/>");
    await expect(get.text(new URL(url), "text")).rejects.toThrow(JobReadError);
  });
});

describe("readGoogleCareers", () => {
  const get = (robots: string, feed: string) => {
    const text = async (url: URL) => (url.pathname === "/robots.txt" ? robots : feed);
    return { text } as unknown as RegisterFetch;
  };

  it("stops when robots.txt closes the feed or the feed is empty, as neither means every job closed", async () => {
    const empty = "<jobs></jobs>";
    await expect(
      readGoogleCareers(get("User-agent: *\nDisallow: /about/careers/", empty)),
    ).rejects.toThrow("blocked");
    await expect(readGoogleCareers(get("User-agent: *\nAllow: /", empty))).rejects.toThrow(
      "Unexpected google",
    );
  });
});
