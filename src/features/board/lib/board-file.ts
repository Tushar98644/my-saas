import zlib from "node:zlib";
import { readJsonFile, type ScanArrays, type ScanData } from "@/features/jobs/lib/files/format";
import {
  keepEveryCard,
  limited,
  Lru,
  newestFiles,
  postingsFor,
  type RunFiles,
  type WordRun,
} from "@/features/jobs/lib/files/read";
import type { BoardCard, BoardData } from "./data";
import { tokensOf, type BoardReady, type Prepared } from "./search";
import type { UsualPay } from "./usual-pay";

// The board's own files of a run (docs/job-files.md "The board's own files"), written by the export
// (src/features/jobs/lib/files/board-export.ts): the rows a public page may show, newest first, with all that
// search.ts prepareBoard works out of them, in columns packed one by one. A search reads only the columns it looks at
// and nothing is worked out on the server, which from the whole scan took a cold one 4 seconds.

export const BOARD_FILES = {
  head: "board/head.br",
  parts: "board/parts.bin",
  rows: "board/rows.bin",
};

const TYPES = {
  Float64Array,
  Float32Array,
  Int32Array,
  Uint32Array,
  Int16Array,
  Uint16Array,
  Uint8Array,
};
export type ColumnType = keyof typeof TYPES;
export type Column =
  | (Float64Array | Float32Array | Int32Array | Uint32Array)
  | (Int16Array | Uint16Array | Uint8Array);

// In the file's order: what one question reads lies together, and is one read.
export const PARTS = {
  // Every search.
  list: [
    ...(["posted", "payMin", "payMax", "payCode", "rep"] as const),
    ...(["region", "workplace", "level", "visa", "startup", "type", "kind", "country"] as const),
    ...(["companyOf", "payOdd", "spots", "companyList", "slugOf", "slugs", "blocks"] as const),
  ],
  // With words: where they lie, the row of each posting, and what tells a role and a company's name.
  words: ["words", "docRows", "occ", "family", "companyText"],
  place: ["city", "cityCountry", "places", "placeTokens", "location", "placeText"],
  few: ["spellings"],
  rest: ["id", "byId", "board", "sources", "company", "names", "facts", "skillAt", "skills"],
} as const;
export type BoardPart = (typeof PARTS)[keyof typeof PARTS][number];

export const partsFor = ({ q, where }: { q: string; where: string }): BoardPart[] => [
  ...PARTS.list,
  ...(q ? PARTS.words : []),
  ...(where ? PARTS.place : []),
];

export type BoardHead = {
  at: number;
  n: number;
  companies: number;
  countries: number;
  skills: [number, string][];
  // Each part's name, what it holds (a column of that array, or JSON), its first byte and its length.
  parts: [name: BoardPart, type: ColumnType | "json", from: number, length: number][];
};

// What a page shows of the jobs beside their columns, this many rows to a block: a page reads the blocks of its rows.
export const BLOCK_ROWS = 64;
export type RowBlock = {
  title: string[];
  location: string[];
  posts: number[];
  first: number[];
  // The posts' first lines (paywall.ts keptOpening). Runs before 2026-12-22 have none.
  opening?: string[];
  // data.ts RowFacts.
  id: number[];
  company: string[];
  place: string[];
  skills: string[][];
  usual: (UsualPay | null)[];
  // 1 for a job that says it is on-site; runs before 2026-12-23 lack it.
  onsite?: number[];
};

let everyRow = false;
// For a script that shows nearly every job (read.ts keepEveryCard): the blocks are read at once and all are kept.
export function keepEveryRow(): void {
  everyRow = true;
  blocks.max = Infinity;
  keepEveryCard();
}

const blocks = new Lru<RowBlock>(1_000);
let held: { version: string; board: Promise<BoardData | null> } | null = null;

// The newest run's; null when it has none. A run that can't be read leaves the one before.
export async function boardFile(): Promise<BoardData | null> {
  const files = await newestFiles();
  if (held?.version === files.version) return held.board;
  // Node before 22.15 can't open them.
  if (typeof zlib.zstdDecompressSync !== "function") return null;
  const before = held;
  const board = openBoard(files);
  const now = { version: files.version, board };
  held = now;
  try {
    return await board;
  } catch (error) {
    if (held === now) held = before;
    if (!before) throw error;
    return before.board;
  }
}

// An object whose fields are read when they are first looked at.
function lazy<T extends object>(known: object, fields: Record<string, () => unknown>): T {
  for (const [name, read] of Object.entries(fields)) {
    let value: unknown;
    Object.defineProperty(known, name, { get: () => (value ??= read()) });
  }
  return known as T;
}

async function openBoard(files: RunFiles): Promise<BoardData | null> {
  const headBytes = await files.read(BOARD_FILES.head);
  if (!headBytes) return null;
  const head = readJsonFile<BoardHead>(headBytes);
  const { n } = head;
  const version = `files:${files.version}`;

  const asked = new Map<BoardPart, Promise<unknown>>();
  const packed = new Map<BoardPart, Uint8Array>();
  // Parts beside each other come in one read.
  async function load(names: readonly BoardPart[] = head.parts.map(([name]) => name)) {
    const missing = head.parts.filter(([name]) => names.includes(name) && !asked.has(name));
    for (let at = 0; at < missing.length;) {
      const from = missing[at]![2];
      let to = from;
      const run: typeof missing = [];
      while (missing[at]?.[2] === to) {
        to += missing[at]![3];
        run.push(missing[at++]!);
      }
      const read = files.read(BOARD_FILES.parts, { from, length: to - from }).then((bytes) => {
        if (!bytes) throw new Error(`Job files ${files.version} have no board parts`);
        for (const [name, , first, length] of run)
          packed.set(name, bytes.subarray(first - from, first - from + length));
      });
      for (const [name] of run) asked.set(name, read);
      // A failed read is asked again.
      read.catch(() => run.forEach(([name]) => asked.delete(name)));
    }
    await Promise.all(names.map((name) => asked.get(name)));
  }
  function part<T>(name: BoardPart): T {
    const bytes = packed.get(name);
    if (!bytes) throw new Error(`The board's ${name} was looked at before it was read`);
    packed.delete(name);
    const type = head.parts.find(([of]) => of === name)![1];
    const open = zlib.zstdDecompressSync(bytes);
    if (type === "json") return JSON.parse(open.toString("utf8")) as T;
    const Type = TYPES[type];
    // A typed array starts at a multiple of its element's size.
    const own = open.byteOffset % Type.BYTES_PER_ELEMENT === 0 ? open : new Uint8Array(open);
    const length = own.byteLength / Type.BYTES_PER_ELEMENT;
    return new Type(own.buffer as ArrayBuffer, own.byteOffset, length) as T;
  }
  const columns = (names: readonly BoardPart[]) =>
    Object.fromEntries(names.map((name) => [name, () => part(name)]));

  let everyBlock: Promise<Buffer | null> | null = null;
  const blockOf = (block: number) =>
    blocks.get(`${version}:${block}`, () =>
      limited(async () => {
        const from = own.blocks[block]!;
        const length = own.blocks[block + 1]! - from;
        if (everyRow) everyBlock ??= files.read(BOARD_FILES.rows);
        const bytes = everyRow
          ? (await everyBlock)?.subarray(from, from + length)
          : await files.read(BOARD_FILES.rows, { from, length });
        if (!bytes) throw new Error(`Job files ${files.version} have no board rows`);
        return readJsonFile<RowBlock>(bytes);
      }),
    );
  async function cards(rows: readonly number[]) {
    const wanted = [...new Set(rows.map((row) => Math.floor(row / BLOCK_ROWS)))];
    const read = new Map(
      await Promise.all(wanted.map(async (block) => [block, await blockOf(block)] as const)),
    );
    return new Map(
      rows.map((row): [number, BoardCard] => {
        const of = read.get(Math.floor(row / BLOCK_ROWS))!;
        const i = row % BLOCK_ROWS;
        return [
          row,
          {
            title: of.title[i]!,
            location: of.location[i]!,
            posts: of.posts[i]!,
            first: of.first[i]!,
            opening: of.opening?.[i],
            facts: {
              id: of.id[i]!,
              company: of.company[i]!,
              place: of.place[i]!,
              skills: of.skills[i]!,
              usual: of.usual[i]!,
              onsite: of.onsite?.[i] === 1,
            },
          },
        ];
      }),
    );
  }

  const arrays = [
    ...([
      "id",
      "board",
      "posted",
      "facts",
      "occ",
      "city",
      "company",
      "places",
      "location",
    ] as const),
    ...(["skillAt", "skills", "payMin", "payMax", "payCode", "rep"] as const),
  ] satisfies (keyof ScanArrays)[];
  const scan = lazy<ScanData>({ n }, columns(arrays));
  const own = lazy<{
    blocks: Uint32Array;
    byId: Int32Array;
    docRows: Int32Array;
    sources: Record<string, string>;
    names: string[];
    spots: Int32Array;
    words: WordRun;
  }>(
    {},
    {
      ...columns(["blocks", "byId", "docRows", "sources", "names", "spots"]),
      words: () => files.words(part("words")),
    },
  );

  const data: BoardData = {
    version,
    updatedAt: head.at,
    scan,
    rowOf(id) {
      const { byId } = own;
      let from = 0;
      for (let to = byId.length - 1; from <= to;) {
        const mid = (from + to) >>> 1;
        const row = byId[mid]!;
        if (scan.id[row] === id) return row;
        if (scan.id[row]! < id) from = mid + 1;
        else to = mid - 1;
      }
      return -1;
    },
    boardSource: (board) => own.sources[board],
    // Its rows say these themselves (nameOf, startup, visa).
    boardCompany: () => "",
    boardStartup: () => false,
    visa: new Map(),
    skillNames: new Map(head.skills),
    postings: (word) => postingsFor(own.words, word),
    docRows: async () => own.docRows,
    cards,
    load,
  };
  const order = new Int32Array(n);
  for (let row = 0; row < n; row++) order[row] = row;
  const ready = lazy<BoardReady>(
    {},
    {
      placeText: () => part<string[]>("placeText")[0],
      companyText: () => part<string[]>("companyText")[0],
      spellings: () =>
        new Map(
          part<[string, number, 0 | 1][]>("spellings").map(([word, weight, known]) => [
            word,
            { weight, known: known === 1 },
          ]),
        ),
    },
  );
  data.prepared = lazy<Prepared>(
    {
      data,
      order,
      shown: new Uint8Array(n).fill(1),
      companies: head.companies,
      countries: head.countries,
      hasRep: true,
      nameOf: (row: number) => own.names[scan.company[row]!]!,
      spotOf: (row: number) => own.spots[row]!,
      ready,
    },
    {
      ...columns(["region", "workplace", "level", "visa", "startup", "type", "kind", "family"]),
      ...columns(["country", "cityCountry", "companyOf", "payOdd", "slugOf", "slugs"]),
      companyList: () => part<string[]>("companyList").map((name) => ({ name })),
      placeTokens: () => part<string[]>("placeTokens").map(tokensOf),
      slugAt: () => new Map(data.prepared!.slugs.map((slug, at) => [slug, at])),
    },
  );
  return data;
}

// Tests: forget the run read.
export function resetBoardFile(): void {
  held = null;
  everyRow = false;
  blocks.clear();
}
