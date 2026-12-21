import { inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyVisa, jobBoards, packedJobs } from "@/db/schema";
import type { ScanData } from "@/features/jobs/lib/files/format";
import { loadLogos } from "@/features/companies/lib/facts/logos";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { readDocs, readIds, type PackJob } from "@/features/jobs/lib/feed/packs";
import { publicConditions } from "@/features/jobs/lib/feed/public-pages";
import { rowsOf, skillNames } from "@/features/jobs/lib/feed/records";
import { companyKey, type VisaFacts } from "@/features/jobs/lib/feed/visa";
import { HOUR_MS } from "@/lib/time";

// What the public board reads, from the job files (JOBS_FROM_FILES=1: the whole scan, meta, word postings, cards
// without links) or, without them, from job_packs: the same scan arrays built from packed_jobs, held an hour per
// instance. Never a link, a board job id or a post.

// posts and first: the job's history (history.ts: posts 7+ days apart, first sighting in minutes), when known.
export type BoardCard = { title: string; location: string; posts?: number; first?: number };

export type BoardData = {
  // Changes with each run of the job files (or each database load): derived arrays are kept per version.
  version: string;
  updatedAt: number;
  scan: ScanData;
  rowOf(id: number): number;
  boardSource(board: number): string | undefined;
  boardCompany(board: number): string;
  // The board is a startup's (job_boards.startup): one flag a board, nothing per job.
  boardStartup(board: number): boolean;
  skillNames: ReadonlyMap<number, string>;
  visa: ReadonlyMap<string, VisaFacts>;
  // The search postings (packs.ts searchDocs): the docs of every word starting with this one, sorted; the ids of
  // "#m<k>" chunks (doc d is chunk floor(d / MAP_DOCS), place d % MAP_DOCS).
  docsOf(word: string): Promise<number[]>;
  chunkIds(chunk: number): Promise<number[]>;
  // Title and place of these jobs, from their cards (never their links).
  cards(ids: readonly number[]): Promise<Map<number, BoardCard>>;
};

export async function boardData(db: Db): Promise<BoardData> {
  const [data] = await Promise.all([
    jobFilesOn() ? fileBoardData() : dbBoardData(db),
    // Which companies have a logo, for the rows built from this data (logoOf). It never throws.
    loadLogos(),
  ]);
  return data;
}

// ---- Job files.

async function fileBoardData(): Promise<BoardData> {
  const { fileJobsByIds, jobFiles, postingsFor, specialDocs } =
    await import("@/features/jobs/lib/files/read");
  const run = await jobFiles();
  return {
    version: `files:${run.version}`,
    updatedAt: run.meta.at,
    scan: run.scan,
    rowOf: (id) => run.indexOf(id),
    boardSource: (board) => run.boards.get(board)?.source,
    boardCompany: (board) => run.boards.get(board)?.company ?? "",
    boardStartup: (board) => run.boards.get(board)?.startup === true,
    skillNames: run.skillNames,
    visa: visaMap(run.version, run.meta.visa),
    async docsOf(word) {
      return union((await postingsFor(run, word)).map(readDocs));
    },
    async chunkIds(chunk) {
      const bytes = await specialDocs(run, `_m${chunk}`);
      return bytes ? readIds(bytes) : [];
    },
    async cards(ids) {
      const jobs = await fileJobsByIds(ids, { withLinks: false });
      return new Map(
        jobs.map((job) => [
          job.id,
          {
            title: job.title,
            location: job.location,
            posts: job.history.posts,
            first: job.history.first,
          },
        ]),
      );
    },
  };
}

let visaCache: { version: string; map: Map<string, VisaFacts> } | null = null;
function visaMap(version: string, rows: readonly [string, boolean, number | null][]) {
  if (visaCache?.version !== version)
    visaCache = {
      version,
      map: new Map(rows.map(([key, ukSponsor, h1bYear]) => [key, { ukSponsor, h1bYear }])),
    };
  return visaCache.map;
}

function union(lists: readonly number[][]): number[] {
  if (lists.length === 1) return lists[0]!;
  return [...new Set(lists.flat())].sort((a, b) => a - b);
}

// ---- The database (job_packs), until the job files serve every instance.

const DB_KEPT_MS = HOUR_MS;
// A word stays under every word it starts (packs.ts searchDocs).
const LAST = String.fromCodePoint(0x10ffff);
let dbLoad: { at: number; data: Promise<BoardData> } | null = null;

function dbBoardData(db: Db, now = Date.now()): Promise<BoardData> {
  if (dbLoad && now - dbLoad.at < DB_KEPT_MS) return dbLoad.data;
  const data = loadFromDb(db, now);
  const entry = { at: now, data };
  data.catch(() => {
    if (dbLoad === entry) dbLoad = null;
  });
  dbLoad = entry;
  return data;
}

type HotRow = {
  id: number | string;
  board: number;
  posted: number;
  flags: number;
  family: number;
  level: number;
  min_years: number;
  occ: number;
  city: number;
  places: string;
  company: string;
  location: string;
  skills: number[] | string;
};

const intArray = (value: number[] | string): number[] =>
  Array.isArray(value)
    ? value.map(Number)
    : value.replace(/[{}]/g, "").split(",").filter(Boolean).map(Number);

async function loadFromDb(db: Db, now: number): Promise<BoardData> {
  // Only what any public page may show (openings of the last 90 days, never Himalayas'), hot columns only.
  const rows = rowsOf<HotRow>(
    await db.execute(sql`
      select ${packedJobs.id} as id, ${packedJobs.board} as board, ${packedJobs.posted} as posted,
        ${packedJobs.flags} as flags, ${packedJobs.family} as family, ${packedJobs.level} as level,
        ${packedJobs.minYears} as min_years, ${packedJobs.occ} as occ, ${packedJobs.city} as city,
        ${packedJobs.places} as places, ${packedJobs.company} as company, ${packedJobs.location} as location,
        ${packedJobs.skills} as skills
      from ${packedJobs} join ${jobBoards} on ${jobBoards.id} = ${packedJobs.board}
      where ${sql.join(publicConditions(now), sql` and `)}`),
  );
  const jobs = rows
    .map(
      (row) =>
        ({
          id: Number(row.id),
          posted: Number(row.posted),
          seen: Number(row.posted),
          flags: Number(row.flags),
          family: Number(row.family),
          level: Number(row.level),
          minYears: Number(row.min_years),
          occ: Number(row.occ),
          city: Number(row.city),
          grp: 0,
          url: "",
          places: row.places,
          oplaces: "",
          company: row.company,
          location: row.location,
          skills: intArray(row.skills),
        }) as PackJob,
    )
    .sort((a, b) => a.id - b.id);
  const { scanOf } = await import("@/features/jobs/lib/files/export");
  const scan = scanOf(jobs);
  const boards = new Map(
    (
      await db
        .select({
          id: jobBoards.id,
          source: jobBoards.source,
          company: jobBoards.company,
          startup: jobBoards.startup,
        })
        .from(jobBoards)
    ).map((board) => [board.id, board]),
  );
  const keys = new Set<string>();
  for (let i = 0; i < scan.n; i++)
    keys.add(
      companyKey(scan.dicts.company[scan.company[i]!] || boards.get(scan.board[i]!)?.company || ""),
    );
  keys.delete("");
  const visa = new Map<string, VisaFacts>();
  const keyList = [...keys];
  for (let at = 0; at < keyList.length; at += 5_000)
    for (const row of await db
      .select({ key: companyVisa.companyKey, uk: companyVisa.ukName, h1b: companyVisa.h1bYear })
      .from(companyVisa)
      .where(inArray(companyVisa.companyKey, keyList.slice(at, at + 5_000))))
      visa.set(row.key, { ukSponsor: row.uk !== null, h1bYear: row.h1b });
  const names = await skillNames(db, scan.skills);
  const byId = new Map<number, number>();
  for (let i = 0; i < scan.n; i++) byId.set(scan.id[i]!, i);
  return {
    version: `db:${now}`,
    updatedAt: now,
    scan,
    rowOf: (id) => byId.get(id) ?? -1,
    boardSource: (board) => boards.get(board)?.source,
    boardCompany: (board) => boards.get(board)?.company ?? "",
    boardStartup: (board) => boards.get(board)?.startup === true,
    skillNames: names,
    visa,
    async docsOf(word) {
      const found = rowsOf<{ docs: Uint8Array }>(
        await db.execute(
          sql`select docs from public.job_words where word >= ${word} and word < ${word + LAST}`,
        ),
      );
      return union(found.map((row) => readDocs(row.docs)));
    },
    async chunkIds(chunk) {
      const [row] = rowsOf<{ docs: Uint8Array }>(
        await db.execute(sql`select docs from public.job_words where word = ${`#m${chunk}`}`),
      );
      return row ? readIds(row.docs) : [];
    },
    async cards(ids) {
      const { jobsByIds } = await import("@/features/jobs/lib/feed/packs");
      const jobs = await jobsByIds(db, ids);
      return new Map(jobs.map((job) => [job.id, { title: job.title, location: job.location }]));
    },
  };
}

// Tests: forget the database load.
export function resetBoardData(): void {
  dbLoad = null;
  visaCache = null;
}
