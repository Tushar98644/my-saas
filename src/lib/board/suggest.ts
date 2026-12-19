import type { Db } from "@/db/client";
import { cityKey } from "@/lib/geo/cities";
import { searchWords } from "@/lib/job-feed/normalize";
import { queryWords } from "@/lib/job-feed/records";
import { HOUR_MS } from "@/lib/time";
import { boardData, type BoardData } from "./data";
import { qRowsFor } from "./postings";
import type { SuggestField, SuggestQuery } from "./query";
import { typicalPay } from "./salaries";
import {
  countBoard,
  preparedFor,
  roleRankOf,
  searchBoard,
  whereTest,
  type BoardFilters,
  type Prepared,
} from "./search";
import { suggestIndexFor, type SuggestIndex } from "./suggest-index";
import {
  foundFor,
  inOrder,
  packKeys,
  SUGGEST_MAX,
  type Candidate,
  type CountedEntry,
  type Entry,
  type Key,
  type Offer,
  type SuggestFile,
  type SuggestItem,
} from "./suggest-match";
import { understand } from "./understand";

// GET /api/board/suggest: what a search box offers while typing, and the correction a search with few jobs gets.

export type { SuggestItem } from "./suggest-match";

type Counted = Pick<SuggestItem, "count" | "pay">;
// Counts are kept per run, as long as the CDN may serve a search's answer (http.ts BOARD_CACHE).
const KEPT_MS = HOUR_MS;
const KEPT_MAX = 5_000;
let kept: { version: string; counts: Map<string, { at: number; value: Counted }> } | null = null;

// One answer's words are read once each, however many names share them.
function sharingWords(data: BoardData): BoardData {
  const read = new Map<string, Promise<number[]>>();
  return {
    ...data,
    docsOf(word) {
      let docs = read.get(word);
      if (!docs) read.set(word, (docs = data.docsOf(word)));
      return docs;
    },
  };
}

async function countOf(
  prep: Prepared,
  data: BoardData,
  field: SuggestField,
  { kind, label }: Candidate["entry"],
  now: number,
): Promise<Counted> {
  if (kept?.version !== data.version) kept = { version: data.version, counts: new Map() };
  const { counts } = kept;
  const key = `${field}|${kind}|${label}`;
  const known = counts.get(key);
  if (known && now - known.at < KEPT_MS && now >= known.at) return known.value;
  // Read as the board reads it, so the number is the one the search shows.
  const value = label.toLowerCase();
  const asked = field === "what" ? { q: value, where: "" } : { q: "", where: value };
  const split = understand(prep, asked, now);
  const { q, where } = split ? { q: split.what, where: split.where } : asked;
  const { total, paid } = countBoard(prep, {
    qRows: await qRowsFor(data, q),
    where: whereTest(prep, where),
    rank: roleRankOf(q),
    now,
  });
  const pay = kind === "role" ? typicalPay(prep, paid) : null;
  const counted = { count: total, ...(pay ? { pay } : {}) };
  if (counts.size >= KEPT_MAX) counts.clear();
  counts.set(key, { at: now, value: counted });
  return counted;
}

export async function suggestions(
  data: BoardData,
  prep: Prepared,
  { field, q }: SuggestQuery,
  now: number,
): Promise<SuggestItem[]> {
  const index = suggestIndexFor(prep, now);
  const keys = field === "what" ? index.what : index.where;
  const typed = field === "what" ? searchWords(q) : cityKey(q);
  // Typed, but nothing a name could start with ("+++"): not the same as an empty box.
  if (q && !typed) return [];
  const found = foundFor(keys, typed, field === "what");
  const shared = sharingWords(data);
  const items: Offer[] = [];
  for (const { entry, whole, score } of found) {
    if (items.length === SUGGEST_MAX) break;
    const counted = await countOf(prep, shared, field, entry, now);
    if (counted.count === 0) continue;
    const { kind, label } = entry;
    items.push({
      item: { kind, label, value: label, ...counted },
      whole,
      boost: score / entry.weight,
    });
  }
  return inOrder(items);
}

// Names the browser holds itself (suggest-match.ts): those with the most jobs of each box, with their counts.
const HELD = 2_500;

export async function suggestFile(
  data: BoardData,
  prep: Prepared,
  now: number,
  held = HELD,
): Promise<SuggestFile> {
  const index = suggestIndexFor(prep, now);
  const shared = sharingWords(data);
  const counted = async (field: SuggestField, keys: readonly Key[]) => {
    const most = [...new Set(keys.map(({ entry }) => entry))]
      .sort((a, b) => b.weight - a.weight)
      .slice(0, held);
    const entries = new Map<Entry, CountedEntry>();
    for (const entry of most)
      entries.set(entry, { ...entry, ...(await countOf(prep, shared, field, entry, now)) });
    return packKeys(
      keys.flatMap((key) => {
        const entry = entries.get(key.entry);
        return entry && entry.count > 0 ? [{ ...key, entry }] : [];
      }),
    );
  };
  return {
    at: data.updatedAt,
    what: await counted("what", index.what),
    where: await counted("where", index.where),
  };
}

export async function boardSuggest(
  db: Db,
  query: SuggestQuery,
  now = Date.now(),
): Promise<{ items: SuggestItem[] }> {
  const data = await boardData(db);
  return { items: await suggestions(data, preparedFor(data, now), query, now) };
}

// ---- "Did you mean": a word no job has, close to one many have.

// Fewer jobs than this and a search may be misspelled.
export const FEW_JOBS = 3;
const MIN_WORD = 4;
// A correction of a search that did find something needs this many times its jobs.
const MUCH_MORE = 10;
const TRIED_WORDS = 3;

// Edits between two words (a swap of neighbours is one), or over `max` when there are more.
export function editsBetween(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      let edits = Math.min(
        last[j]! + 1,
        row[j - 1]! + 1,
        last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        edits = Math.min(edits, before[j - 2]! + 1);
      row.push(edits);
      if (edits < least) least = edits;
    }
    if (least > max) return max + 1;
    before = last;
    last = row;
  }
  return last[b.length]!;
}

// The words closest to a misspelled one: fewest edits, then the same first letter, then a role or skill before a
// company, then the most jobs.
function closeWords(index: SuggestIndex, word: string): string[] {
  const max = word.length >= 8 ? 2 : 1;
  const close: { text: string; edits: number; first: boolean; known: boolean; weight: number }[] =
    [];
  for (const [text, { weight, known }] of index.words()) {
    if (text.length < MIN_WORD || Math.abs(text.length - word.length) > max || weight < FEW_JOBS)
      continue;
    const edits = editsBetween(word, text, max);
    if (edits > max || edits === 0) continue;
    close.push({ text, edits, first: text[0] === word[0], known, weight });
  }
  return close
    .sort(
      (a, b) =>
        a.edits - b.edits ||
        Number(b.first) - Number(a.first) ||
        Number(b.known) - Number(a.known) ||
        b.weight - a.weight,
    )
    .slice(0, TRIED_WORDS)
    .map(({ text }) => text);
}

// The query with its misspelled words corrected, when that search has jobs under the same filters; null when every
// word is one jobs, roles, skills or companies use.
export async function correctedQuery(
  prep: Prepared,
  filters: BoardFilters,
  total: number,
): Promise<string | null> {
  const { data } = prep;
  const index = suggestIndexFor(prep, filters.now);
  const words = queryWords(filters.query.q);
  const wrong: { at: number; close: string[] }[] = [];
  for (const [at, word] of words.entries()) {
    if (word.length < MIN_WORD || /\d/.test(word)) continue;
    if (index.words().has(word) || index.roleWords.has(word)) continue;
    if ((await data.docsOf(word)).length >= FEW_JOBS) continue;
    const close = closeWords(index, word);
    if (close.length === 0) return null;
    wrong.push({ at, close });
  }
  if (wrong.length === 0) return null;
  for (let turn = 0; turn < TRIED_WORDS; turn++) {
    const fixed = [...words];
    // The last misspelled word's other readings are tried; the rest keep their closest.
    wrong.forEach(({ at, close }, i) => {
      fixed[at] = i === wrong.length - 1 ? (close[turn] ?? "") : close[0]!;
    });
    if (fixed.includes("")) return null;
    const q = fixed.join(" ");
    const found = searchBoard(prep, {
      ...filters,
      query: { ...filters.query, q },
      qRows: await qRowsFor(data, q),
      rank: roleRankOf(q),
    }).total;
    if (found > 0 && found >= total * MUCH_MORE) return q;
  }
  return null;
}
