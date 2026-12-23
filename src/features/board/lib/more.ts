import type { Db } from "@/db/client";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import { boardJobOf, type BoardJob } from "./board";
import { PARTS, type BoardPart } from "./board-file";
import { boardData, type BoardCard } from "./data";
import { titleKey } from "./display";
import { preparedFor, type Prepared, oldestShown } from "./search";

// GET /api/board/[id]/more: jobs like this one at other companies, and the same company's other jobs.

export const MORE_MAX = 4;
// Read for each list, so repeats found by their titles leave enough.
const READ = 16;

// What moreRows and a row of the board read.
const MORE_PARTS: BoardPart[] = [
  ...PARTS.list,
  ...(["id", "byId", "occ", "city", "facts", "company", "names"] as const),
];

export type BoardMore = { similar: BoardJob[]; company: BoardJob[] };

// The rows closest to a job: the same occupation (its exact O*NET detail before the others), then the same kind of role; within each the same level, then the
// same city, country or both remote; newest first on a tie. And its company's other rows, newest first.
export function moreRows(prep: Prepared, row: number): { similar: number[]; company: number[] } {
  const { scan } = prep.data;
  const fresh = oldestShown(prep.data);
  const occupation = (i: number) => Math.floor(scan.occ[i]! / 100);
  const family = (i: number) => (scan.facts[i]! >> FACTS_SHIFT.family) & 31;
  const occ = occupation(row);
  const kind = family(row);
  const companySlug = (i: number) =>
    prep.companyOf[i]! < 0 ? -1 : prep.slugOf[prep.companyOf[i]!]!;
  const own = prep.companyOf[row]!;
  const ownSlug = companySlug(row);
  const sameCompany = (i: number) =>
    own >= 0 && (prep.companyOf[i] === own || (ownSlug >= 0 && companySlug(i) === ownSlug));
  const rep = scan.rep;
  const taken = new Set<number>();
  if (rep && rep[row] !== 0) taken.add(rep[row]!);
  const isRepeat = (i: number) => !!rep && rep[i] !== 0 && taken.has(rep[i]!);
  const company: number[] = [];
  const byScore: number[][] = Array.from({ length: 32 }, () => []);
  for (const i of prep.order) {
    if (scan.posted[i]! < fresh) break;
    if (i === row || isRepeat(i)) continue;
    if (sameCompany(i)) {
      if (company.length < READ) {
        company.push(i);
        if (rep && rep[i] !== 0) taken.add(rep[i]!);
      }
      continue;
    }
    const tier =
      occ > 0 && occupation(i) === occ
        ? scan.occ[i] === scan.occ[row]
          ? 3
          : 2
        : kind > 0 && family(i) === kind
          ? 1
          : 0;
    if (tier === 0) continue;
    const place =
      scan.city[row]! > 0 && scan.city[i] === scan.city[row]
        ? 3
        : prep.country[row]! >= 0 && prep.country[i] === prep.country[row]
          ? 2
          : prep.workplace[row] === 1 && prep.workplace[i] === 1
            ? 1
            : 0;
    const list = byScore[tier * 8 + (prep.level[i] === prep.level[row] ? 4 : 0) + place]!;
    if (list.length < READ) list.push(i);
  }
  const similar: number[] = [];
  for (const i of byScore.reverse().flat()) {
    if (similar.length === READ) break;
    if (isRepeat(i)) continue;
    similar.push(i);
    if (rep && rep[i] !== 0) taken.add(rep[i]!);
  }
  return { similar, company };
}

export async function boardMore(
  db: Db,
  publicId: string,
  now = Date.now(),
): Promise<BoardMore | null> {
  const id = listingIdOf(publicId.trim());
  if (id === null) return null;
  const data = await boardData(db, MORE_PARTS);
  const prep = preparedFor(data, now);
  const { scan } = data;
  const row = data.rowOf(id);
  if (row < 0 || prep.shown[row] !== 1) return null;
  if (scan.posted[row]! < oldestShown(data)) return null;
  const { similar, company } = moreRows(prep, row);
  const cards = await data.cards([row, ...similar, ...company]);
  // One row a company and title, as the board folds its pages (board.ts groupRepeats).
  const keyOf = (i: number, card: BoardCard) =>
    `${prep.companyOf[i]! >= 0 ? prep.companyOf[i] : prep.nameOf(i)}|${titleKey(card.title, card.location)}`;
  const own = cards.get(row);
  const seen = new Set(own ? [keyOf(row, own)] : []);
  const jobsOf = (rows: readonly number[]) => {
    const out: BoardJob[] = [];
    for (const i of rows) {
      if (out.length === MORE_MAX) break;
      const card = cards.get(i);
      if (!card || seen.has(keyOf(i, card))) continue;
      seen.add(keyOf(i, card));
      out.push(boardJobOf(prep, i, card, now));
    }
    return out;
  };
  return { similar: jobsOf(similar), company: jobsOf(company) };
}
