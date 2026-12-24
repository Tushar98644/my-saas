import { promisify } from "node:util";
import { brotliCompress, brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import type { Cold } from "@/features/jobs/lib/store/packs";
import type { Bundled } from "./layout";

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

// u32 count, then per entry u16 name length, name (UTF-8), u32 length, bytes.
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

export type ScanArrays = {
  id: Float64Array;
  board: Uint16Array;
  // least(posted, seen), in minutes since 1970.
  posted: Int32Array;
  facts: Int32Array;
  occ: Int32Array;
  city: Int32Array;
  grp: Int32Array;
  urlHash: Int32Array;
  company: Int32Array;
  places: Int32Array;
  location: Int32Array;
  // Job i's skill ids are skills[skillAt[i] .. skillAt[i + 1]).
  skillAt: Uint32Array;
  skills: Uint16Array;
  payMin: Float32Array;
  payMax: Float32Array;
  payCode: Uint16Array;
  // 0 for a job posted once; absent in old runs and in scans built without titles.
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

const columnOf = (data: ScanData, name: (typeof COLUMNS)[number][0]) =>
  data[name] ?? new Int32Array(data.n);

// Zeroed columns for n jobs and empty dictionaries; `rep` only when asked.
export function emptyScan(n: number, skills: number, rep = false): ScanData {
  const out = { n, dicts: { company: [], places: [], location: [] } } as unknown as ScanData;
  for (const [name, Type] of COLUMNS) {
    const length = name === "skillAt" ? n + 1 : name === "skills" ? skills : n;
    if (name !== "rep" || rep) (out as Record<string, unknown>)[name] = new Type(length);
  }
  return out;
}

// The columns a row carries as they are: no dictionary word, no skill list.
export const PLAIN_COLUMNS = [
  "id",
  "board",
  "posted",
  "facts",
  "occ",
  "city",
  "grp",
  "urlHash",
  "payMin",
  "payMax",
  "payCode",
] as const;

const MAGIC = 0x314a534f; // "OSJ1"

// u32 magic, u32 header length, header JSON, then each column 8-byte aligned; all Brotli'd.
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

// Copied only when it doesn't start at 0: typed arrays need offsets aligned to their elements.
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
    if (length === undefined) {
      (out as Record<string, unknown>)[name] = new Type(header.n);
      return;
    }
    (out as Record<string, unknown>)[name] = new Type(buffer, at, length);
    at += align(length * Type.BYTES_PER_ELEMENT);
  });
  return out;
}

// No links, board ids or posts; dedupes and hashes are empty, as no reader needs them.
export type CardShard = {
  ids: number[];
  dedupes: number[];
  hashes: number[];
  hp: number[];
  hf: number[];
  cold: Cold;
};

export type LinkShard = { ids: number[]; ext: string[]; url: string[] };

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
  registers?: { readAt: number; approvals: [string, number][] };
  words: string[];
  postBoards: number[];
  docs: number;
  maps: number;
  regions?: Record<string, number>;
  // [first byte, length] in the work file; absent in older runs.
  work?: Record<string, [number, number]>;
  bundles?: Bundles;
};

// Word files are [bundle, first byte, length]; without `per` a file holds OLD_SHARDS_IN_FILE.
export type Bundles = {
  per?: number;
  cards: number[];
  words: Record<string, [number, number, number]>;
} & Partial<Record<Bundled, number[]>>;
