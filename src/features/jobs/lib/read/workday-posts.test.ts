import { describe, expect, it } from "vitest";
import type { WorkdayBoard } from "./careers";
import { contentHash, olderHash } from "./normalize";
import type { StapplyFiles } from "./stapply";
import { readWorkday } from "./workday";
import { readWorkdayPosts } from "./workday-posts";

const NOW = Date.UTC(2026, 11, 22, 6);
const BOARD: WorkdayBoard = {
  tenant: "acme",
  site: "Careers",
  host: "acme.wd5.myworkdayjobs.com",
} as WorkdayBoard;
const PATH = "/job/Boston/Senior-Analyst_JR1";

const row = (url: string, more = {}) => ({
  url,
  location: "Boston, Massachusetts | Austin, Texas",
  country_iso: "US",
  employment_type: "FULL_TIME",
  posted_at: "2026-12-20T00:00:00+00:00",
  is_stale: false,
  raw: '{"externalPath": "x", "remoteType": "Hybrid"}',
  description: "Work with **Python** and SQL.",
  ...more,
});

const filesOf = (rows: unknown[], generated_at = "2026-12-21T14:30:02+00:00"): StapplyFiles => ({
  manifest: async () => ({ generated_at, by_ats: { workday: { rows: rows.length } } }),
  async *rows<T>(_: string, __: readonly string[], wants: (row: T) => boolean = () => true) {
    yield (rows as T[]).filter(wants);
  },
});
const FILES = filesOf([
  row(`https://acme.wd5.myworkdayjobs.com/en-US/careers${PATH}`),
  row("https://acme.wd5.myworkdayjobs.com/Careers/job/Boston/Gone_JR2", { is_stale: true }),
  row("https://other.wd5.myworkdayjobs.com/Careers/job/Boston/Else_JR3"),
]);

describe("Workday posts from a file", () => {
  it("holds the open posts of the asked sites, whatever the link's language", async () => {
    const posts = (await readWorkdayPosts([BOARD], NOW, FILES))!;
    expect(posts.size).toBe(1);
    expect(posts.find(BOARD, PATH)).toMatchObject({ type: "FULL_TIME", remoteType: "Hybrid" });
    expect(posts.find(BOARD, "/job/Boston/Gone_JR2")).toBeNull();
    posts.close();
  });

  it("gives nothing from an old file or without sites", async () => {
    const old = filesOf([], "2026-12-10T00:00:00+00:00");
    expect(await readWorkdayPosts([BOARD], NOW, old)).toBeNull();
    expect(await readWorkdayPosts([], NOW, FILES)).toBeNull();
  });

  it("fills a listed job from the file without a request, and never asks again for one older rules read", async () => {
    const listing = (title: string, externalPath: string) => ({
      title,
      externalPath,
      locationsText: "Boston",
      postedOn: "Posted 2 Days Ago",
      bulletFields: [],
    });
    const asked: string[] = [];
    const read = (stored: Map<string, number>, filed = true) =>
      readWorkday(
        BOARD,
        "Acme",
        {
          text: async () => "",
          json: async (url) => {
            asked.push(url.pathname);
            return {
              total: 2,
              jobPostings: [
                listing("Senior Analyst", PATH),
                listing("Nurse", "/job/Boston/Nurse_JR9"),
              ],
              facets: [],
            };
          },
        },
        async () => stored,
        {
          readAt: NOW,
          deadline: Date.now() + 600_000,
          posts: { left: 0 },
          ...(filed ? { filed: () => readWorkdayPosts([BOARD], NOW, FILES) } : {}),
        },
      );
    const { raws } = await read(new Map());
    const [analyst] = raws;
    expect(analyst).toMatchObject({ title: "Senior Analyst", employmentType: "full_time" });
    expect(analyst!.text).toContain("Python");
    expect(analyst!.location).toMatch(/^Hybrid/);
    expect(asked.some((path) => path.includes("/job/"))).toBe(false);

    // Stored by the version before: kept as it is, though requests are left.
    const plain = (await read(new Map(), false)).raws;
    if (plain.length > 0) {
      const stored = new Map(plain.map((job) => [job.externalId, olderHash(job)]));
      expect(stored.get(plain[0]!.externalId)).not.toBe(contentHash(plain[0]!));
      await read(stored, false);
    }
    expect(asked.some((path) => path.includes("/job/"))).toBe(false);
  });
});
