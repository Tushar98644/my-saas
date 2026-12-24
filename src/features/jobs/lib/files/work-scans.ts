import { familyOf, FLAG, packOccupation, unpackOccupation } from "../store/codes";
import { FACTS_SHIFT } from "../store/packs";
import type { RoleGate } from "../match/role-gate";
import { narrowestFamily } from "../match/roles";
import type { ScanData } from "./format";
import { subsetScan } from "./regions";

// For one role: reading all 2 million jobs took a server that has just started 3 seconds.

const homes = new Map<number, string>();
function homeOf(occ: number): string {
  let home = homes.get(occ);
  if (home === undefined) {
    const code = unpackOccupation(occ);
    home = (code && narrowestFamily(code)) || `o${Math.trunc(occ / 10_000_000)}`;
    homes.set(occ, home);
  }
  return home;
}

// Null for a job with neither a kind nor an occupation: no role gate lets it in (role-gate.ts).
function cellOf(family: string | null, occ: number): string | null {
  const home = occ ? homeOf(occ) : null;
  if (!family) return home;
  return home && home !== family ? `${family}~${home}` : family;
}

// With every copy of its openings, which a page may show in their place.
export function splitByWork(scan: ScanData): Map<string, ScanData> {
  const rows = new Map<string, Set<number>>();
  const cellsOf = new Map<string, Set<string>>();
  const keyOf = (i: number) => `${scan.board[i]}:${scan.grp[i]}`;
  const put = (cell: string, i: number) => {
    const list = rows.get(cell);
    if (list) list.add(i);
    else rows.set(cell, new Set([i]));
  };
  for (let i = 0; i < scan.n; i++) {
    const facts = scan.facts[i]!;
    if ((facts & FLAG.lead) === 0) continue;
    const cell = cellOf(familyOf((facts >> FACTS_SHIFT.family) & 31), scan.occ[i]!);
    if (!cell) continue;
    put(cell, i);
    if ((facts & FLAG.hasCopies) === 0) continue;
    const key = keyOf(i);
    const cells = cellsOf.get(key);
    if (cells) cells.add(cell);
    else cellsOf.set(key, new Set([cell]));
  }
  for (let i = 0; i < scan.n; i++)
    if ((scan.facts[i]! & FLAG.copy) !== 0)
      for (const cell of cellsOf.get(keyOf(i)) ?? []) put(cell, i);
  return new Map(
    [...rows].map(([cell, list]) => [
      cell,
      subsetScan(
        scan,
        [...list].sort((a, b) => a - b),
      ),
    ]),
  );
}

export function workCellsFor(gate: RoleGate, cells: readonly string[]): string[] {
  const homesWanted = new Set(gate.codes.map((code) => homeOf(packOccupation(code))));
  return cells.filter((cell) => {
    const [kind, home = kind] = cell.split("~");
    return gate.codes.length > 0
      ? homesWanted.has(home!) || cell === gate.family
      : kind === gate.family;
  });
}
