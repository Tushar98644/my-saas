import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Db } from "@/db/client";
import type { LeanAssets } from "@/lean/assets";
import { renderJobList, renderJobListHub } from "@/lean/pages/job-list";
import { LEAN_ASSET_DIR, LIVE_SCRIPT } from "@/lean/paths";
import { cdnKeyOf, filesOnCdn, keepEmails } from "@/lean/served";
import { sheetInside } from "@/lean/sheet";
import { boardPage, type BoardJob, type BoardResponse } from "@/features/board/lib/board";
import { keepEveryRow } from "@/features/board/lib/board-file";
import { boardData } from "@/features/board/lib/data";
import { qRowsFor } from "@/features/board/lib/postings";
import { currencyCounts, mainCurrency, quantile, sortedYearly } from "@/features/board/lib/pay";
import { parseBoardQuery } from "@/features/board/lib/query";
import {
  preparedFor,
  roleRankOf,
  searchBoard,
  TOP_CITIES,
  type Prepared,
} from "@/features/board/lib/search";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { currencyOfCode, currencyPart } from "@/features/jobs/lib/facts/pay";
import { VISA_MARK } from "@/features/jobs/lib/facts/visa";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import {
  chooseLists,
  JOB_LISTS_PATH,
  jobListPath,
  JOBS_TO_KEEP_A_LIST,
  listInstead,
  ONE_COMPANY_AT_MOST,
  type CountOf,
  type JobList,
  type ListFacts,
} from "@/features/jobs/lib/lists/lists";
import { SEO_PATHS } from "@/content/paths";
import { urlsetXml } from "@/lib/seo/job-sitemaps";
import { absoluteUrl } from "@/lib/seo/urls";
import { contentType } from "@/lib/r2/content-type";
import { ASSET_PREFIX, movedPage } from "./company-html";
import { IMMUTABLE } from "./layout";
import type { FileSink } from "./sink";

export const LIST_PREFIX = "pages/jobs";
export const LISTS_SITEMAP = `${LIST_PREFIX}/sitemap.xml`;
export const LISTS_MANIFEST = "job-lists/manifest.br";
const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const AT_ONCE = 16;

const BUSY_LIST = 1_000;
const REST_DAYS = 4;
const DAY = 24 * 60 * 60 * 1_000;

// "<hash> <day written>", "<hash>" alone in old runs, or "moved".
type Manifest = { assets: string[]; pages: Record<string, string> };
export const openLists = (manifest: Uint8Array | null): string[] =>
  Object.entries(manifest ? decodeJson<Manifest>(manifest).pages : {}).flatMap(([page, held]) =>
    held === "moved" ? [] : [page],
  );
export type JobListStats = {
  lists: number;
  written: number;
  gone: number;
  repeats: number;
  jobs: number;
  bytes: number;
};
export type ListSource = {
  countOf: CountOf;
  pageOf: (params: Readonly<Record<string, string>>) => Promise<BoardResponse>;
  factsOf: (list: JobList, jobs: Int32Array, shown: readonly BoardJob[]) => ListFacts;
};

export const listFile = (list: Pick<JobList, "path">) => `${LIST_PREFIX}/${list.path}.html`;
const HUB_FILE = `${LIST_PREFIX}/index.html`;
const ALL_OF: Readonly<Record<string, string>> = {
  in: JOB_LISTS_PATH,
  startups: SEO_PATHS.startupJobs,
};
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
      const { every = [] } = searchBoard(prep, {
        query,
        qRows: await qRowsFor(data, query.q),
        where: null,
        now,
        rank: roleRankOf(query.q),
        every: true,
      });
      const { country, cityCountry } = prep;
      return {
        jobs: Int32Array.from(every).sort(),
        countries: groupBy(every, (row) => country[row]!).map(([at, jobs]) => ({
          code: COUNTRY_CODES[at]!,
          jobs,
        })),
        cities: groupBy(every, (row) => (cityCountry[row]! >= 0 ? data.scan.city[row]! : -1))
          .map(([city, jobs]) => ({ city, jobs }))
          .sort((a, b) => b.jobs.length - a.jobs.length || a.city - b.city)
          .slice(0, TOP_CITIES),
      };
    },
    factsOf: (list, jobs, shown) => factsOf(prep, jobs, shown, list.place === null),
    pageOf: (params) => boardPage(noDb, queryOf(params), now),
  };
}

function groupBy(rows: readonly number[], of: (row: number) => number): [number, Int32Array][] {
  const groups = new Map<number, number[]>();
  for (const row of rows) {
    const at = of(row);
    if (at < 0) continue;
    const group = groups.get(at);
    if (group) group.push(row);
    else groups.set(at, [row]);
  }
  return [...groups].map(([at, group]) => [at, Int32Array.from(group).sort()]);
}

const SKILLED_SHARE = 0.4;
const SKILLED_POSTS = 20;
const TOP_SKILLS = 6;
const SKILL_SHARE = 0.1;

function factsOf(
  prep: Prepared,
  jobs: Int32Array,
  shown: readonly BoardJob[],
  world: boolean,
): ListFacts {
  const { scan, skillNames } = prep.data;
  const rows = Array.from(jobs);
  const paid = rows.filter((row) => scan.payCode[row] !== 0 && prep.payOdd[row] !== 1);
  const main = mainCurrency(currencyCounts(scan, paid), world);
  const yearly = sortedYearly(
    scan,
    paid.filter((row) => currencyPart(scan.payCode[row]!) === main?.[0]),
  );
  const counts = new Map<number, number>();
  let skilled = 0;
  for (const row of rows) {
    const to = scan.skillAt[row + 1]!;
    if (to > scan.skillAt[row]!) skilled++;
    for (let at = scan.skillAt[row]!; at < to; at++)
      counts.set(scan.skills[at]!, (counts.get(scan.skills[at]!) ?? 0) + 1);
  }
  const offers = (row: number) => ((scan.facts[row]! >> FACTS_SHIFT.visa) & 3) === VISA_MARK.offers;
  const top = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, TOP_SKILLS);
  return {
    pay: main
      ? {
          low: quantile(yearly, 0.25),
          middle: quantile(yearly, 0.5),
          high: quantile(yearly, 0.75),
          currency: currencyOfCode(main[0] << 3)!,
          n: yearly.length,
        }
      : null,
    skills:
      skilled >= SKILLED_POSTS && skilled >= rows.length * SKILLED_SHARE
        ? top.flatMap(([skill, n]) => {
            const name = skillNames.get(skill);
            return name && n >= skilled * SKILL_SHARE ? [{ name, share: n / skilled }] : [];
          })
        : [],
    offers: rows.filter(offers).length,
    offering: new Set(
      shown.flatMap(({ id }) => {
        const row = prep.data.rowOf(listingIdOf(id) ?? NaN);
        return row >= 0 && offers(row) ? [id] : [];
      }),
    ),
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
  const { total: jobs } = await source.pageOf({});
  const { lists: chosen, instead } = await chooseLists(source.countOf, { had, max });
  // A half-read run would turn good pages into ones that send people away.
  if (chosen.length === 0 || chosen.length < had.size / 2)
    throw new Error(
      `${chosen.length} job lists found, ${had.size} had pages last time; nothing was written.`,
    );

  // First: a list that is mostly one company's has no page, and no other page may link to it.
  const answers = new Map<string, BoardResponse>();
  await eachAtOnce(chosen, async (list) => {
    const data = await source.pageOf(list.params);
    const most = data.topCompanies[0]?.count ?? 0;
    if (data.total >= JOBS_TO_KEEP_A_LIST && most <= data.total * ONE_COMPANY_AT_MOST)
      answers.set(list.path, data);
  });
  const lists = chosen.flatMap((list) => {
    const data = answers.get(list.path);
    return data ? [{ ...list, total: data.total }] : [];
  });
  const live = new Set(lists.map(({ path: page }) => page));
  const gone = [...new Set([...Object.keys(last.pages), ...Object.keys(ALL_OF)])].filter(
    (page) => !live.has(page),
  );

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
    repeats: instead.size,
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
      facts: source.factsOf(list, list.jobs, answers.get(list.path)!.jobs),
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
  await eachAtOnce(gone, async (page) => {
    pages[page] = "moved";
    if (last.pages[page] === "moved") return;
    const near = listInstead(page, live, instead);
    const to = near ? jobListPath({ path: near }) : (ALL_OF[page.split("/")[0]!] ?? JOB_LISTS_PATH);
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
  // Last, so a run that stops half way writes those pages again.
  await sink.put("private", LISTS_MANIFEST, encodeJson(manifest, 5));
  return stats;
}
