import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Db } from "@/db/client";
import type { LeanAssets } from "@/lean/assets";
import { renderJobList, renderJobListHub } from "@/lean/pages/job-list";
import { LEAN_ASSET_DIR, LIVE_SCRIPT } from "@/lean/paths";
import { cdnKeyOf, filesOnCdn, keepEmails } from "@/lean/served";
import { sheetInside } from "@/lean/sheet";
import { boardPage, type BoardResponse } from "@/features/board/lib/board";
import { keepEveryRow } from "@/features/board/lib/board-file";
import { boardData } from "@/features/board/lib/data";
import { qRowsFor } from "@/features/board/lib/postings";
import { parseBoardQuery } from "@/features/board/lib/query";
import { preparedFor, roleRankOf, searchBoard, whereTest } from "@/features/board/lib/search";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import {
  chooseLists,
  JOB_LISTS_PATH,
  jobListPath,
  ONE_COMPANY_AT_MOST,
  type CountOf,
  type JobList,
} from "@/features/jobs/lib/lists/lists";
import { urlsetXml } from "@/lib/seo/job-sitemaps";
import { absoluteUrl } from "@/lib/seo/urls";
import { contentType } from "@/lib/r2/content-type";
import { ASSET_PREFIX, movedPage } from "./company-html";
import { IMMUTABLE } from "./layout";
import type { FileSink } from "./sink";

// The job list pages (src/features/jobs/lib/lists) as finished HTML files in the public bucket, beside the company pages and
// served the same way (docs/job-files.md "Job list pages"): next.config.ts rewrites /jobs/... to them, so a visit runs
// nothing on Vercel and reads nothing from a database. Written each day from the newest job files.

export const LIST_PREFIX = "pages/jobs";
export const LISTS_SITEMAP = `${LIST_PREFIX}/sitemap.xml`;
// Private: which lists have a page, and what each page held.
export const LISTS_MANIFEST = "job-lists/manifest.br";
// The pages change every day, so the CDN keeps one a day, not the company pages' three.
const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
// Pages drawn at once: most of one is waiting for its jobs' files.
const AT_ONCE = 16;

// The newest jobs on a list change daily: a big one is written every day, a small one every fourth, a quarter of them
// a day.
const BUSY_LIST = 1_000;
const REST_DAYS = 4;
const DAY = 24 * 60 * 60 * 1_000;

// A page's "<hash> <day written>" ("<hash>" alone before 2026-12-21), or "moved".
type Manifest = { assets: string[]; pages: Record<string, string> };
export type JobListStats = {
  lists: number;
  written: number;
  gone: number;
  jobs: number;
  bytes: number;
};
// What the pages are made from: the job files' own search, or a test's.
export type ListSource = {
  countOf: CountOf;
  pageOf: (params: Readonly<Record<string, string>>) => Promise<BoardResponse>;
};

export const listFile = (list: Pick<JobList, "path">) => `${LIST_PREFIX}/${list.path}.html`;
const HUB_FILE = `${LIST_PREFIX}/index.html`;
const hashOf = (html: string) => createHash("sha256").update(html).digest("base64url").slice(0, 16);
const itsTurn = (page: string, now: number) =>
  (createHash("sha256").update(page).digest()[0]! + Math.floor(now / DAY)) % REST_DAYS === 0;

// In files mode nothing here reads a database; a read that tries fails loudly.
const noDb = new Proxy({} as Db, {
  get() {
    throw new Error("job lists read the job files only");
  },
});

function queryOf(params: Readonly<Record<string, string>>) {
  const parsed = parseBoardQuery(new URLSearchParams(params));
  if (!parsed.ok) throw new Error(`job lists: ${parsed.message}`);
  return parsed.query;
}

export async function jobFilesSource(now: number): Promise<ListSource> {
  keepEveryRow();
  const data = await boardData(noDb);
  const prep = preparedFor(data, now);
  return {
    async countOf(params) {
      const query = queryOf(params);
      const result = searchBoard(prep, {
        query,
        qRows: await qRowsFor(data, query.q),
        where: whereTest(prep, query.where),
        now,
        rank: roleRankOf(query.q),
        cities: true,
      });
      return {
        total: result.total,
        countries: result.facets.country,
        cities: result.topCities.map(({ city, count }) => ({ city, n: count })),
      };
    },
    pageOf: (params) => boardPage(noDb, queryOf(params), now),
  };
}

async function eachAtOnce<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  const left = items.values();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const item of left) await run(item);
    }),
  );
}

export async function exportJobLists(
  sink: FileSink,
  {
    source,
    companyPages,
    assets: built,
    previous,
    publicDir = path.join(process.cwd(), "public"),
    now = Date.now(),
    max,
  }: {
    source: ListSource;
    // Slugs of the companies with a page of their own (LIVE_PAGES).
    companyPages: ReadonlySet<string>;
    assets: LeanAssets;
    previous: Uint8Array | null;
    publicDir?: string;
    now?: number;
    max?: number;
  },
): Promise<JobListStats> {
  const assets = { ...built, js: LIVE_SCRIPT };
  const styled = await sheetInside(assets, publicDir);
  const inside = (html: string) => filesOnCdn(styled(html));
  const last: Manifest = previous ? decodeJson<Manifest>(previous) : { assets: [], pages: {} };
  const had = new Set(Object.keys(last.pages).filter((page) => last.pages[page] !== "moved"));
  const { total: jobs } = await source.countOf({});
  const chosen = await chooseLists(source.countOf, { had, max });
  // A half-read run would turn good pages into ones that send people away.
  if (chosen.length === 0 || chosen.length < had.size / 2)
    throw new Error(
      `${chosen.length} job lists found, ${had.size} had pages last time; nothing was written.`,
    );

  // Each page's jobs first: a list that is mostly one company's has no page, and no other page may link to it.
  const answers = new Map<string, BoardResponse>();
  await eachAtOnce(chosen, async (list) => {
    const data = await source.pageOf(list.params);
    const most = data.topCompanies[0]?.count ?? 0;
    if (data.jobs.length > 0 && most <= data.total * ONE_COMPANY_AT_MOST)
      answers.set(list.path, data);
  });
  const lists = chosen.flatMap((list) => {
    const data = answers.get(list.path);
    return data ? [{ ...list, total: data.total }] : [];
  });
  const live = new Set(lists.map(({ path: page }) => page));
  const gone = Object.keys(last.pages).filter((page) => !live.has(page));

  const folder = path.join(publicDir, LEAN_ASSET_DIR);
  const names = (await readdir(folder)).filter(
    (name) => contentType(name) && `/${LEAN_ASSET_DIR}/${name}` !== LIVE_SCRIPT,
  );
  const known = new Set(last.assets);
  const newNames = names.filter((name) => !known.has(name));
  await sink.begin(lists.length * 40 * 1024, lists.length + gone.length + newNames.length + 3);
  // Every file a page links to goes up before the page.
  await Promise.all(
    newNames.map(async (name) => {
      const bytes = await readFile(path.join(folder, name));
      const about = { type: contentType(name), cache: IMMUTABLE };
      for (const key of [`${ASSET_PREFIX}/${name}`, cdnKeyOf(name)])
        await sink.put("public", key, bytes, about);
    }),
  );

  const stats: JobListStats = {
    lists: lists.length,
    written: 0,
    gone: gone.length,
    jobs,
    bytes: 0,
  };
  const today = new Date(now).toISOString().slice(0, 10);
  const pages: Record<string, string> = {};
  const put = async (file: string, html: string) => {
    const body = Buffer.from(keepEmails(html));
    stats.written++;
    stats.bytes += body.length;
    await sink.put("public", file, body, { type: "text/html; charset=utf-8", cache: CACHE });
  };
  await eachAtOnce(lists, async (list) => {
    const drawn = await renderJobList(list, answers.get(list.path)!, lists, assets, {
      pages: companyPages,
      now,
    });
    const html = inside(drawn);
    const before = last.pages[list.path];
    const hash = hashOf(html);
    if (
      before &&
      before !== "moved" &&
      (before.split(" ")[0] === hash || (list.total < BUSY_LIST && !itsTurn(list.path, now)))
    ) {
      pages[list.path] = before;
      return;
    }
    await put(listFile(list), html);
    pages[list.path] = `${hash} ${today}`;
  });
  // An address that lost its page sends people on to the same work anywhere, or to all the lists.
  await eachAtOnce(gone, async (page) => {
    pages[page] = "moved";
    if (last.pages[page] === "moved") return;
    const wider = page.split("/")[0]!;
    const to = live.has(wider) ? jobListPath({ path: wider }) : JOB_LISTS_PATH;
    await put(`${LIST_PREFIX}/${page}.html`, movedPage("en", "Jobs", to));
  });
  await put(HUB_FILE, inside(await renderJobListHub(lists, jobs, assets)));
  await sink.put(
    "public",
    LISTS_SITEMAP,
    Buffer.from(
      urlsetXml([
        { url: absoluteUrl(JOB_LISTS_PATH), lastModified: today },
        ...lists.map((list) => ({
          url: absoluteUrl(jobListPath(list)),
          lastModified: pages[list.path]!.split(" ")[1] ?? today,
        })),
      ]),
    ),
    { type: "application/xml; charset=utf-8", cache: CACHE },
  );
  const manifest: Manifest = { assets: [...new Set([...last.assets, ...names])], pages };
  // Last, so a run that stops half way writes those pages again rather than losing track of them.
  await sink.put("private", LISTS_MANIFEST, encodeJson(manifest, 5));
  return stats;
}
