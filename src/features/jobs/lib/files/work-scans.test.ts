import { expect, it } from "vitest";
import { occupationCodes } from "@/features/jobs/lib/job-titles";
import { gateAllows, roleGate } from "@/features/jobs/lib/match/role-gate";
import { familyOf, FLAG, packOccupation, unpackOccupation } from "@/features/jobs/lib/store/codes";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import { ROLE_FAMILIES } from "@/features/jobs/lib/types";
import { decodeScan, encodeScan } from "./format";
import { mergeScans } from "./regions";
import { pick, rowOf, syntheticScan } from "./synthetic-scan";
import { splitByWork, workCellsFor } from "./work-scans";

it("gives every role each opening its gate lets in, once, with all its copies", () => {
  const scan = syntheticScan(12_000);
  const codes = occupationCodes();
  const leads = new Map<string, number>();
  for (let i = 0; i < scan.n; i++) {
    // The first of a board's group leads it, as a build marks them.
    const key = `${scan.board[i]}:${scan.grp[i]}`;
    const family = i % 4 === 0 ? 0 : 1 + (i % ROLE_FAMILIES.length);
    const flag = leads.has(key) ? FLAG.copy : FLAG.lead | FLAG.hasCopies;
    if (!leads.has(key)) leads.set(key, i);
    scan.facts[i] = flag | (family << FACTS_SHIFT.family);
    scan.occ[i] = i % 5 === 0 ? 0 : packOccupation(pick(codes));
  }
  const cells = new Map(
    [...splitByWork(scan)].map(([cell, part]) => [cell, decodeScan(encodeScan(part))]),
  );
  const jobOf = (i: number) => ({
    family: familyOf((scan.facts[i]! >> FACTS_SHIFT.family) & 31),
    occupation: scan.occ[i] ? unpackOccupation(scan.occ[i]!) : null,
  });
  const gates = [
    ...codes.map((occupation) => roleGate({ occupation, family: null })!),
    ...ROLE_FAMILIES.map((family) => roleGate({ occupation: null, family })!),
    roleGate({ occupation: "15-1252.00", family: "data" })!,
  ];
  let most = 0;
  for (const gate of gates) {
    const read = mergeScans(workCellsFor(gate, [...cells.keys()]).map((cell) => cells.get(cell)!));
    const rows = new Map<number, ReturnType<typeof rowOf>[]>();
    for (let i = 0; i < read.n; i++)
      rows.set(read.id[i]!, [...(rows.get(read.id[i]!) ?? []), rowOf(read, i)]);
    for (const [key, lead] of leads) {
      if (!gateAllows(gate, jobOf(lead))) continue;
      if (rows.get(scan.id[lead]!)?.length !== 1) expect.fail(`opening ${key} is not there once`);
    }
    most = Math.max(most, read.n);
  }
  expect(most).toBeLessThan(scan.n / 2);

  // One role in full: its rows are the scan's own, and no copy of theirs is missing.
  const nurse = roleGate({ occupation: "29-1141.00", family: null })!;
  const read = mergeScans(workCellsFor(nurse, [...cells.keys()]).map((cell) => cells.get(cell)!));
  const byId = new Map(Array.from({ length: scan.n }, (_, i) => [scan.id[i]!, i]));
  const got = new Set<number>();
  for (let i = 0; i < read.n; i++) {
    expect(rowOf(read, i)).toEqual(rowOf(scan, byId.get(read.id[i]!)!));
    got.add(read.id[i]!);
  }
  for (let i = 0; i < scan.n; i++) {
    const lead = leads.get(`${scan.board[i]}:${scan.grp[i]}`)!;
    if (gateAllows(nurse, jobOf(lead))) expect(got.has(scan.id[i]!)).toBe(true);
  }
  expect(got.size).toBeGreaterThan(0);
});
