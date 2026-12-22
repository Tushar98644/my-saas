import { promisify } from "node:util";
import zlib from "node:zlib";
import {
  BLOCK_ROWS,
  BOARD_FILES,
  PARTS,
  type BoardHead,
  type BoardPart,
  type Column,
  type ColumnType,
  type RowBlock,
} from "@/features/board/lib/board-file";
import { rowFacts } from "@/features/board/lib/board";
import type { BoardCard } from "@/features/board/lib/data";
import { placeTextOf, type Prepared } from "@/features/board/lib/search";
import { companyText, spellings } from "@/features/board/lib/suggest-index";
import { jsonFile, jsonFileAside, type Bundles } from "./format";

// Writes the board's own files of a run (src/features/board/lib/board-file.ts) from the whole scan as search.ts
// prepareBoard reads it: the rows it shows, in its order, with everything it worked out.

// Zstandard: four times as fast to open as Brotli, for a tenth more bytes.
const zstd = promisify(zlib.zstdCompress);
const pack = (bytes: Uint8Array) =>
  zstd(bytes, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } });

const pick = <T extends Column>(column: T, order: Int32Array): T => {
  const out = new (column.constructor as new (n: number) => T)(order.length);
  for (let row = 0; row < order.length; row++) out[row] = column[order[row]!]!;
  return out;
};

// Numbers from 1 for the distinct values, 0 for null.
function numbered<T>(order: Int32Array, valueOf: (row: number) => T | null): Int32Array {
  const numbers = new Map<T, number>();
  return Int32Array.from(order, (row) => {
    const value = valueOf(row);
    if (value === null) return 0;
    if (!numbers.has(value)) numbers.set(value, numbers.size + 1);
    return numbers.get(value)!;
  });
}

export async function boardFiles(
  prep: Prepared,
  // Each scan row's card, each search doc's scan row (data.ts rowsOfDocs), and where the word files lie.
  from: {
    cardOf: (row: number) => Required<Omit<BoardCard, "facts">>;
    docRows: Int32Array;
    words: Bundles["words"];
  },
  // Compresses a few at a time (export.ts inOrder).
  inOrder: <T>(count: number, make: (at: number) => Promise<T>) => Promise<T[]>,
): Promise<[name: string, bytes: Uint8Array][]> {
  const { order, data } = prep;
  const { scan } = data;
  const n = order.length;
  const rowAt = new Int32Array(scan.n).fill(-1);
  order.forEach((row, at) => (rowAt[row] = at));

  const names = new Map<string, number>();
  const company = Int32Array.from(order, (row) => {
    const name = prep.nameOf(row);
    if (!names.has(name)) names.set(name, names.size);
    return names.get(name)!;
  });
  const skillAt = new Uint32Array(n + 1);
  order.forEach((row, at) => {
    skillAt[at + 1] = skillAt[at]! + scan.skillAt[row + 1]! - scan.skillAt[row]!;
  });
  const skills = new Uint16Array(skillAt[n]!);
  order.forEach((row, at) =>
    skills.set(scan.skills.subarray(scan.skillAt[row]!, scan.skillAt[row + 1]!), skillAt[at]!),
  );

  const blocks = await inOrder(Math.ceil(n / BLOCK_ROWS), (block) => {
    const rows = [...order.subarray(block * BLOCK_ROWS, (block + 1) * BLOCK_ROWS)];
    const cards = rows.map(from.cardOf);
    const facts = rows.map((row, i) => rowFacts(prep, row, cards[i]!.location));
    const made: RowBlock = {
      title: cards.map(({ title }) => title),
      location: cards.map(({ location }) => location),
      posts: cards.map(({ posts }) => posts),
      first: cards.map(({ first }) => first),
      opening: cards.map(({ opening }) => opening),
      id: facts.map(({ id }) => id),
      company: facts.map((fact) => fact.company),
      place: facts.map(({ place }) => place),
      skills: facts.map((fact) => fact.skills),
      usual: facts.map(({ usual }) => usual),
      onsite: facts.map(({ onsite }) => (onsite ? 1 : 0)),
    };
    return jsonFileAside(made);
  });
  const blockAt = new Uint32Array(blocks.length + 1);
  blocks.forEach((bytes, at) => (blockAt[at + 1] = blockAt[at]! + bytes.byteLength));

  const boards = new Set(order.length ? pick(scan.board, order) : []);
  const { rep } = scan;
  const own = <K extends "posted" | "payMin" | "payMax" | "payCode">(name: K) =>
    pick(scan[name], order);
  const values: Record<BoardPart, Column | object> = {
    posted: own("posted"),
    payMin: own("payMin"),
    payMax: own("payMax"),
    payCode: own("payCode"),
    rep: numbered(order, (row) => rep?.[row] || null),
    region: pick(prep.region, order),
    workplace: pick(prep.workplace, order),
    level: pick(prep.level, order),
    visa: pick(prep.visa, order),
    startup: pick(prep.startup, order),
    type: pick(prep.type, order),
    kind: pick(prep.kind, order),
    country: pick(prep.country, order),
    companyOf: pick(prep.companyOf, order),
    payOdd: pick(prep.payOdd, order),
    // Only repeats are asked where they are.
    spots: numbered(order, (row) => (rep?.[row] ? prep.spotOf(row) : null)),
    companyList: prep.companyList.map(({ name }) => name),
    slugOf: prep.slugOf,
    slugs: prep.slugs,
    blocks: blockAt,
    words: from.words,
    docRows: from.docRows.map((row) => (row < 0 ? -1 : rowAt[row]!)),
    occ: pick(scan.occ, order),
    family: pick(prep.family, order),
    companyText: [companyText(prep)],
    city: pick(scan.city, order),
    cityCountry: pick(prep.cityCountry, order),
    places: pick(scan.places, order),
    placeTokens: scan.dicts.places,
    location: pick(scan.location, order),
    placeText: [placeTextOf(scan.dicts.location)],
    spellings: [...spellings(prep)].map(([word, { weight, known }]) => [
      word,
      weight,
      known ? 1 : 0,
    ]),
    id: pick(scan.id, order),
    // The scan is in id order.
    byId: rowAt.filter((at) => at >= 0),
    board: pick(scan.board, order),
    sources: Object.fromEntries([...boards].map((board) => [board, data.boardSource(board)])),
    company,
    names: [...names.keys()],
    facts: pick(scan.facts, order),
    skillAt,
    skills,
  };
  const listed = Object.values(PARTS).flat() as BoardPart[];
  const packed = await inOrder(listed.length, (at) => {
    const value = values[listed[at]!];
    return pack(
      ArrayBuffer.isView(value)
        ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
        : Buffer.from(JSON.stringify(value), "utf8"),
    );
  });
  let first = 0;
  const head: BoardHead = {
    at: data.updatedAt,
    n,
    companies: prep.companies,
    countries: prep.countries,
    skills: [...data.skillNames],
    parts: listed.map((name, at) => {
      const value = values[name];
      const type = ArrayBuffer.isView(value) ? (value.constructor.name as ColumnType) : "json";
      const part = [name, type, first, packed[at]!.byteLength] as const;
      first += part[3];
      return [...part];
    }),
  };
  return [
    [BOARD_FILES.head, jsonFile(head)],
    [BOARD_FILES.parts, Buffer.concat(packed)],
    [BOARD_FILES.rows, Buffer.concat(blocks)],
  ];
}
