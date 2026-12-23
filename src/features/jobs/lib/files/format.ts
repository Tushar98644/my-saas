import { promisify } from "node:util";
import { brotliCompress, brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import type { Cold } from "@/features/jobs/lib/store/packs";
import type { Bundled } from "./layout";

// The job files' byte formats (docs/job-files.md).

const bytesOf = (bytes: Uint8Array | string) =>
  typeof bytes === "string" ? Buffer.from(bytes, "utf8") : bytes;
const brotliOptions = (input: Uint8Array, quality: number, text: boolean) => ({
  params: {
    [constants.BROTLI_PARAM_QUALITY]: quality,
    [constants.BROTLI_PARAM_MODE]: text
      ? constants.BROTLI_MODE_TEXT
      : constants.BROTLI_MODE_GENERIC,
    [constants.BROTLI_PARAM_SIZE_HINT]: input.byteLength,
  },
});
export function brotli(bytes: Uint8Array | string, quality = 9, text = false): Buffer {
  const input = bytesOf(bytes);
  return brotliCompressSync(input, brotliOptions(input, quality, text));
}
// The same off the main thread, so a script that writes thousands of files uses every core.
const compress = promisify(brotliCompress);
export function brotliAside(
  bytes: Uint8Array | string,
  quality = 9,
  text = false,
): Promise<Buffer> {
  const input = bytesOf(bytes);
  return compress(input, brotliOptions(input, quality, text));
}
export const unbrotli = (bytes: Uint8Array): Buffer => brotliDecompressSync(bytes);

export const jsonFile = (value: unknown, quality = 9) =>
  brotli(JSON.stringify(value), quality, true);
export const jsonFileAside = (value: unknown, quality = 9) =>
  brotliAside(JSON.stringify(value), quality, true);
export const readJsonFile = <T>(bytes: Uint8Array): T =>
  JSON.parse(unbrotli(bytes).toString("utf8")) as T;

// Named byte strings in one file: u32 count, then per entry u16 name length, name (UTF-8), u32 length, bytes.
export function packEntries(entries: readonly (readonly [string, Uint8Array])[]): Buffer {
  const names = entries.map(([name]) => Buffer.from(name, "utf8"));
  const size = entries.reduce(
    (n, [, bytes], i) => n + 6 + names[i]!.byteLength + bytes.byteLength,
    4,
  );
  const out = Buffer.alloc(size);
  let at = out.writeUInt32LE(entries.length, 0);
  entries.forEach(([, bytes], i) => {
    at = out.writeUInt16LE(names[i]!.byteLength, at);
    at += names[i]!.copy(out, at);
    at = out.writeUInt32LE(bytes.byteLength, at);
    out.set(bytes, at);
    at += bytes.byteLength;
  });
  return out;
}

export function unpackEntries(bytes: Uint8Array): Map<string, Uint8Array> {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Map<string, Uint8Array>();
  let at = 4;
  for (let i = 0, n = buf.readUInt32LE(0); i < n; i++) {
    const nameLength = buf.readUInt16LE(at);
    const name = buf.toString("utf8", at + 2, at + 2 + nameLength);
    at += 2 + nameLength;
    const length = buf.readUInt32LE(at);
    out.set(name, buf.subarray(at + 4, at + 4 + length));
    at += 4 + length;
  }
  return out;
}

// ---- The scan: every stored job's hot fields as typed arrays, in id order (match scan, public pages, counts).

export type ScanArrays = {
  id: Float64Array;
  board: Uint16Array;
  // least(posted, seen) in minutes, as packs.ts hot posted.
  posted: Int32Array;
  // packs.ts hotFacts: flags (13 bits) | hybrid | family << 14 | level << 19 | min years << 22 |
  // said on-site << 27 | visa mark << 28.
  facts: Int32Array;
  occ: Int32Array;
  city: Int32Array;
  grp: Int32Array;
  urlHash: Int32Array;
  // Indexes into the dictionaries below.
  company: Int32Array;
  places: Int32Array;
  location: Int32Array;
  // Job i's skill ids are skills[skillAt[i] .. skillAt[i + 1]).
  skillAt: Uint32Array;
  skills: Uint16Array;
  // The pay range as posted (pay.ts): its two ends, and its currency and period as payCodeOf (0: none).
  payMin: Float32Array;
  payMax: Float32Array;
  payCode: Uint16Array;
  // Repeats (repeats.ts): the same job (board, company and title key) posted in more places share a number above 0;
  // 0 for a job posted once. Optional: scans built without titles (the database load) and old runs have none.
  rep?: Int32Array;
};
export type ScanDicts = { company: string[]; places: string[]; location: string[] };
export type ScanData = ScanArrays & { n: number; dicts: ScanDicts };

const COLUMNS = [
  ["id", Float64Array],
  ["board", Uint16Array],
  ["posted", Int32Array],
  ["facts", Int32Array],
  ["occ", Int32Array],
  ["city", Int32Array],
  ["grp", Int32Array],
  ["urlHash", Int32Array],
  ["company", Int32Array],
  ["places", Int32Array],
  ["location", Int32Array],
  ["skillAt", Uint32Array],
  ["skills", Uint16Array],
  ["payMin", Float32Array],
  ["payMax", Float32Array],
  ["payCode", Uint16Array],
  ["rep", Int32Array],
] as const;

// A scan without repeats writes an all-zero column (a few bytes once Brotli'd).
const columnOf = (data: ScanData, name: (typeof COLUMNS)[number][0]) =>
  data[name] ?? new Int32Array(data.n);

const MAGIC = 0x314a534f; // "OSJ1"

// u32 magic, u32 header length, header JSON ({n, dicts, lengths}), then each column 8-byte aligned; all Brotli'd.
export const encodeScan = (data: ScanData, quality = 9): Buffer => brotli(scanBytes(data), quality);
export const encodeScanAside = (data: ScanData, quality = 9): Promise<Buffer> =>
  brotliAside(scanBytes(data), quality);

function scanBytes(data: ScanData): Buffer {
  const header = Buffer.from(
    JSON.stringify({
      n: data.n,
      dicts: data.dicts,
      lengths: COLUMNS.map(([name]) => columnOf(data, name).length),
    }),
    "utf8",
  );
  const align = (n: number) => Math.ceil(n / 8) * 8;
  let size = align(8 + header.byteLength);
  for (const [name] of COLUMNS) size += align(columnOf(data, name).byteLength);
  const out = Buffer.alloc(size);
  out.writeUInt32LE(MAGIC, 0);
  out.writeUInt32LE(header.byteLength, 4);
  header.copy(out, 8);
  let at = align(8 + header.byteLength);
  for (const [name] of COLUMNS) {
    const column = columnOf(data, name);
    out.set(new Uint8Array(column.buffer, column.byteOffset, column.byteLength), at);
    at += align(column.byteLength);
  }
  return out;
}

export const decodeScan = (file: Uint8Array): ScanData => scanFrom(unbrotli(file));

// The scan in an opened (decompressed) file. Its columns look into those bytes, copied only when they don't start at
// 0: typed arrays need their offsets aligned to their element size.
export function scanFrom(raw: Buffer): ScanData {
  const buffer = (raw.byteOffset === 0 ? raw.buffer : new Uint8Array(raw).buffer) as ArrayBuffer;
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== MAGIC) throw new Error("Not a job scan file");
  const headerLength = view.getUint32(4, true);
  const header = JSON.parse(Buffer.from(buffer, 8, headerLength).toString("utf8")) as {
    n: number;
    dicts: ScanDicts;
    lengths: number[];
  };
  const align = (n: number) => Math.ceil(n / 8) * 8;
  let at = align(8 + headerLength);
  const out = { n: header.n, dicts: header.dicts } as ScanData;
  COLUMNS.forEach(([name, Type], i) => {
    const length = header.lengths[i];
    // A column added after this file was written (the pay columns, repeats): every job has none.
    if (length === undefined) {
      (out as Record<string, unknown>)[name] = new Type(header.n);
      return;
    }
    (out as Record<string, unknown>)[name] = new Type(buffer, at, length);
    at += align(length * Type.BYTES_PER_ELEMENT);
  });
  return out;
}

// ---- Cards: the jobs of one shard (layout.ts cardShard) as packs.ts's columnar cold object, without links,
// board ids (ext) or posts, plus each job's history (history.ts: posts and first sighting, minutes).
// dedupes and hashes are empty: no reader needs them, and they were a tenth of the cards (until 2026-12-22).
export type CardShard = {
  ids: number[];
  dedupes: number[];
  hashes: number[];
  hp: number[];
  hf: number[];
  cold: Cold;
};

// ---- Private links: each job's board id and its whole apply link (jobUrlOf), by id.
export type LinkShard = { ids: number[]; ext: string[]; url: string[] };

// ---- Meta: what every reader needs once per run.
export type MetaFile = {
  version: string;
  at: number;
  counts: { openJobs: number; matchable: number; checkedAt: number | null; builtAt: number };
  // [skill, sid or null, weight or null]
  skills: [string, number | null, number | null][];
  // [id, source, token, company, startup, yc, last read]
  boards: [number, string, string, string, boolean, string | null, number | null][];
  // [board, company, name, city, roles, remote, hybrid, newest]
  companies: [number, string, string, number, number, number, number, number][];
  // [company key, UK sponsor, H-1B year]
  visa: [string, boolean, number | null][];
  // Word files (layout.ts wordFile) and the boards that keep feed posts.
  words: string[];
  postBoards: number[];
  // The search postings' special rows (packs.ts searchDocs): openings in all, and how many "#m<k>" files.
  docs: number;
  maps: number;
  // Jobs in each region scan file (regions.ts); absent in runs written before them, read whole then.
  regions?: Record<string, number>;
  // Each kind of work's part of the work file (work-scans.ts): [first byte, length]. Absent in runs written before it.
  work?: Record<string, [number, number]>;
  // Absent in runs written before them, whose shards and word files are files of their own.
  bundles?: Bundles;
};

// Where each small file lies in the files that hold many of them: a kind's shard lengths in shard order (`per` to a
// file, OLD_SHARDS_IN_FILE when it doesn't say), and each word file's [bundle, first byte, length]. Runs before
// 2026-12-22 bundle only the cards and words.
export type Bundles = {
  per?: number;
  cards: number[];
  words: Record<string, [number, number, number]>;
} & Partial<Record<Bundled, number[]>>;
