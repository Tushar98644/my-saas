import { inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyVisa, jobBoards, packedJobs } from "@/db/schema";
import type { ScanData } from "@/features/jobs/lib/files/format";
import { loadLogos } from "@/features/companies/lib/facts/logos";
import { loadCompanyPages } from "@/features/jobs/lib/files/company-pages";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { MAP_DOCS, readIds, type PackJob } from "@/features/jobs/lib/store/packs";
import { publicConditions } from "@/features/jobs/lib/companies/public-pages";
import { rowsOf, skillNames } from "@/features/jobs/lib/read/records";
import { companyKey, type VisaFacts } from "@/features/jobs/lib/facts/visa";
import { HOUR_MS } from "@/lib/time";
import { boardFile, resetBoardFile, type BoardPart } from "./board-file";
import type { Prepared } from "./search";
import type { UsualPay } from "./usual-pay";

// Never a link, a board job id or a post.

export type RowFacts = {
  id: number;
  company: string;
  place: string;
  skills: string[];
  usual: UsualPay | null;
  // The "onsite" filter also holds jobs that say nothing of it.
  onsite: boolean;
};

export type BoardCard = {
  title: string;
  location: string;
  posts?: number;
  first?: number;
  opening?: string;
  facts?: RowFacts;
};

export type BoardData = {
  // Changes with each run of the job files: derived arrays are kept per version.
  version: string;
  updatedAt: number;
  scan: ScanData;
  rowOf(id: number): number;
  boardSource(board: number): string | undefined;
  boardCompany(board: number): string;
  boardStartup(board: number): boolean;
  skillNames: ReadonlyMap<number, string>;
  visa: ReadonlyMap<string, VisaFacts>;
  postings(word: string): Promise<Uint8Array[]>;
  docRows(): Promise<Int32Array>;
  cards(rows: readonly number[]): Promise<Map<number, BoardCard>>;
  load(parts?: readonly BoardPart[]): Promise<void>;
  prepared?: Prepared;
};

export async function boardData(db: Db, parts?: readonly BoardPart[]): Promise<BoardData> {
  const [data] = await Promise.all([
    jobFilesOn() ? fileBoardData(parts) : dbBoardData(db),
    loadLogos(),
    loadCompanyPages(),
  ]);
  return data;
}

let scanned: BoardData | null = null;
const whole = async () => {};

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

// Id maps are "#m<k>": doc d is map floor(d / MAP_DOCS), place d % MAP_DOCS.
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

const DB_KEPT_MS = HOUR_MS;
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

export function resetBoardData(): void {
  dbLoad = null;
  visaCache = null;
  scanned = null;
  resetBoardFile();
}
