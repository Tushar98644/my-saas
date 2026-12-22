import { inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyVisa, jobBoards, packedJobs } from "@/db/schema";
import type { ScanData } from "@/features/jobs/lib/files/format";
import { loadLogos } from "@/features/companies/lib/facts/logos";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { MAP_DOCS, readIds, type PackJob } from "@/features/jobs/lib/store/packs";
import { publicConditions } from "@/features/jobs/lib/companies/public-pages";
import { rowsOf, skillNames } from "@/features/jobs/lib/read/records";
import { companyKey, type VisaFacts } from "@/features/jobs/lib/facts/visa";
import { HOUR_MS } from "@/lib/time";
import { boardFile, resetBoardFile, type BoardPart } from "./board-file";
import type { Prepared } from "./search";
import type { UsualPay } from "./usual-pay";

// What the public board reads, from the job files (JOBS_FROM_FILES=1: the board's own files, board-file.ts, or in a run
// without them the whole scan, meta, word postings and cards without links) or, without them, from job_packs: the same
// scan arrays built from packed_jobs, held an hour per instance. Never a link, a board job id or a post.

// What a job's row says beside its title, as a page of the list shows it.
export type RowFacts = {
  id: number;
  company: string;
  place: string;
  skills: string[];
  usual: UsualPay | null;
  // Its post or board says the work is on-site; the "onsite" filter also holds jobs that say nothing of it.
  onsite: boolean;
};

// posts and first: the job's history (history.ts: posts 7+ days apart, first sighting in minutes), when known.
export type BoardCard = {
  title: string;
  location: string;
  posts?: number;
  first?: number;
  // Its post's first lines (paywall.ts keptOpening). Absent: the run has none for it.
  opening?: string;
  // From the board's own files; else read from the scan.
  facts?: RowFacts;
};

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
  // The search postings (packs.ts searchDocs): the docs of every word starting with this one, a list a word; and each
  // doc's scan row, -1 for none.
  postings(word: string): Promise<Uint8Array[]>;
  docRows(): Promise<Int32Array>;
  // Title and place of these rows, from their cards (never their links).
  cards(rows: readonly number[]): Promise<Map<number, BoardCard>>;
  // Reads these columns, every one when it isn't said, before anything looks at them. Only a board file comes in parts.
  load(parts?: readonly BoardPart[]): Promise<void>;
  // The rows already worked out (search.ts prepareBoard), from a board file.
  prepared?: Prepared;
};

// parts: the columns a question needs (board-file.ts partsFor); every one when it isn't said.
export async function boardData(db: Db, parts?: readonly BoardPart[]): Promise<BoardData> {
  const [data] = await Promise.all([
    jobFilesOn() ? fileBoardData(parts) : dbBoardData(db),
    // Which companies have a logo, for the rows built from this data (logoOf). It never throws.
    loadLogos(),
  ]);
  return data;
}

// ---- Job files.

let scanned: BoardData | null = null;
const whole = async () => {};

// The rows of a scan alone, which nobody searches by words: the export's own (board-export.ts), or one job's
// (board.ts boardJobAlone).
type OfScan = Omit<BoardData, "rowOf" | "postings" | "docRows" | "cards" | "load">;
export const dataOfScan = (data: OfScan & Partial<BoardData>): BoardData => ({
  rowOf: () => -1,
  postings: async () => [],
  docRows: async () => new Int32Array(),
  cards: async () => new Map(),
  load: whole,
  ...data,
});

async function fileBoardData(parts?: readonly BoardPart[]): Promise<BoardData> {
  const own = await boardFile();
  if (own) {
    await own.load(parts);
    return own;
  }
  const { fileCards, jobFiles, postingsFor, specialDocs } =
    await import("@/features/jobs/lib/files/read");
  const run = await jobFiles();
  const version = `files:${run.version}`;
  if (scanned?.version === version) return scanned;
  const rowOf = (id: number) => run.indexOf(id);
  const { scan } = run;
  scanned = {
    version,
    updatedAt: run.meta.at,
    scan,
    rowOf,
    boardSource: (board) => run.boards.get(board)?.source,
    boardCompany: (board) => run.boards.get(board)?.company ?? "",
    boardStartup: (board) => run.boards.get(board)?.startup === true,
    skillNames: run.skillNames,
    visa: visaMap(run.version, run.meta.visa),
    postings: (word) => postingsFor(run, word),
    docRows: once(async () =>
      rowsOfDocs(
        await Promise.all(
          Array.from({ length: run.meta.maps }, (_, chunk) => specialDocs(run, `_m${chunk}`)),
        ),
        rowOf,
      ),
    ),
    cards: async (rows) => byRow(scan, rows, await fileCards(rows.map((row) => scan.id[row]!))),
    load: whole,
  };
  return scanned;
}

// Kept after its first reading; a failed one isn't.
function once<T>(read: () => Promise<T>): () => Promise<T> {
  let kept: Promise<T> | null = null;
  return () => {
    if (kept) return kept;
    const value = read();
    value.catch(() => (kept = null));
    return (kept = value);
  };
}

const byRow = <T>(scan: ScanData, rows: readonly number[], cards: ReadonlyMap<number, T>) =>
  new Map(
    rows.flatMap((row) => {
      const card = cards.get(scan.id[row]!);
      return card ? [[row, card] as const] : [];
    }),
  );

// Each doc's row, from the id maps ("#m<k>": doc d is map floor(d / MAP_DOCS), place d % MAP_DOCS).
export function rowsOfDocs(
  maps: readonly (Uint8Array | null | undefined)[],
  rowOf: (id: number) => number,
): Int32Array {
  const rows = new Int32Array(maps.length * MAP_DOCS).fill(-1);
  maps.forEach((bytes, chunk) => {
    if (bytes) rows.set(readIds(bytes).map(rowOf), chunk * MAP_DOCS);
  });
  return rows;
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
  // Only what any public page may show (openings, never Himalayas'), hot columns only.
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
  const rowOf = (id: number) => byId.get(id) ?? -1;
  return {
    version: `db:${now}`,
    updatedAt: now,
    scan,
    rowOf,
    boardSource: (board) => boards.get(board)?.source,
    boardCompany: (board) => boards.get(board)?.company ?? "",
    boardStartup: (board) => boards.get(board)?.startup === true,
    skillNames: names,
    visa,
    async postings(word) {
      const found = rowsOf<{ docs: Uint8Array }>(
        await db.execute(
          sql`select docs from public.job_words where word >= ${word} and word < ${word + LAST}`,
        ),
      );
      return found.map((row) => row.docs);
    },
    docRows: once(async () => {
      const maps: Uint8Array[] = [];
      for (const { word, docs } of rowsOf<{ word: string; docs: Uint8Array }>(
        await db.execute(
          sql`select word, docs from public.job_words where word >= '#m' and word < '#n'`,
        ),
      ))
        maps[Number(word.slice(2))] = docs;
      return rowsOfDocs(Array.from(maps), rowOf);
    }),
    async cards(rows) {
      const { jobsByIds } = await import("@/features/jobs/lib/store/packs");
      const jobs = await jobsByIds(
        db,
        rows.map((row) => scan.id[row]!),
      );
      return byRow(
        scan,
        rows,
        new Map(jobs.map(({ id, title, location, opening }) => [id, { title, location, opening }])),
      );
    },
    load: whole,
  };
}

// Tests: forget the database load.
export function resetBoardData(): void {
  dbLoad = null;
  visaCache = null;
  scanned = null;
  resetBoardFile();
}
