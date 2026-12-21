import { describe, expect, it } from "vitest";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { acceptedPlaces } from "@/features/jobs/lib/feed/looking-for";
import { PLACE_GROUPS } from "@/features/jobs/lib/feed/types";
import { decodeScan, encodeScan, type ScanData } from "./format";
import {
  mergeScans,
  regionFileOf,
  regionFilesFor,
  REGIONS,
  SHARED,
  splitScan,
  subsetScan,
} from "./regions";

// A fixed seed: a scan of openings and their copies with every kind of place string.
let state = 0x2545f491;
const random = () => {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 2 ** 32;
};
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;

function syntheticScan(n: number): ScanData {
  const placeStrings = [
    "",
    "*",
    "US",
    "US g:north_america g:americas",
    "DE g:eu g:europe g:emea",
    "GB g:europe g:emea",
    "IN g:apac",
    "JP g:apac",
    "AU g:anz g:apac",
    "BR g:latam g:americas",
    "KZ",
    "US GB",
    "g:emea",
    "NG",
    "AE",
  ];
  const rows: { id: number; board: number; grp: number; places: string }[] = [];
  let id = 2 ** 38;
  while (rows.length < n) {
    const board = 1 + Math.floor(random() * 40);
    const grp = Math.floor(random() * 2 ** 30);
    const copies = random() < 0.3 ? 1 + Math.floor(random() * 3) : 0;
    for (let c = 0; c <= copies; c++) {
      id += 1 + Math.floor(random() * 1000);
      rows.push({ id, board, grp, places: c === 0 || random() < 0.5 ? pick(placeStrings) : "US" });
    }
  }
  const scan: ScanData = {
    n: rows.length,
    dicts: {
      company: ["", "Acme", "Beta"],
      places: ["", ...placeStrings.slice(1)],
      location: [""],
    },
    id: Float64Array.from(rows, (row) => row.id),
    board: Uint16Array.from(rows, (row) => row.board),
    posted: Int32Array.from(rows, () => Math.floor(random() * 1e6)),
    facts: Int32Array.from(rows, () => Math.floor(random() * 2 ** 20)),
    occ: Int32Array.from(rows, () => Math.floor(random() * 1e6)),
    city: Int32Array.from(rows, () => Math.floor(random() * 50)),
    grp: Int32Array.from(rows, (row) => row.grp),
    urlHash: Int32Array.from(rows, () => Math.floor(random() * 2 ** 30)),
    company: Int32Array.from(rows, () => Math.floor(random() * 3)),
    places: Int32Array.from(rows, (row) =>
      row.places === "" ? 0 : placeStrings.indexOf(row.places),
    ),
    location: new Int32Array(rows.length),
    skillAt: new Uint32Array(rows.length + 1),
    skills: new Uint16Array(0),
    payMin: Float32Array.from(rows, (_, i) => (i % 3 === 0 ? 50_000 + i : 0)),
    payMax: Float32Array.from(rows, (_, i) => (i % 3 === 0 ? 60_000 + i : 0)),
    payCode: Uint16Array.from(rows, (_, i) => (i % 3 === 0 ? 8 : 0)),
  };
  const skills: number[] = [];
  for (let i = 0; i < scan.n; i++) {
    scan.skillAt[i] = skills.length;
    for (let k = Math.floor(random() * 4); k > 0; k--) skills.push(1 + Math.floor(random() * 99));
  }
  scan.skillAt[scan.n] = skills.length;
  scan.skills = Uint16Array.from(skills);
  return scan;
}

// What match-index.ts fileScored's places test keeps.
const keeps = (pl: string, accepted: Set<string>) =>
  pl === "" || accepted.has(pl) || pl.split(" ").some((word) => accepted.has(word));

const rowOf = (scan: ScanData, i: number) => ({
  id: scan.id[i],
  board: scan.board[i],
  posted: scan.posted[i],
  facts: scan.facts[i],
  occ: scan.occ[i],
  city: scan.city[i],
  grp: scan.grp[i],
  urlHash: scan.urlHash[i],
  payMin: scan.payMin[i],
  payMax: scan.payMax[i],
  payCode: scan.payCode[i],
  company: scan.dicts.company[scan.company[i]!],
  places: scan.dicts.places[scan.places[i]!],
  location: scan.dicts.location[scan.location[i]!],
  skills: [...scan.skills.subarray(scan.skillAt[i]!, scan.skillAt[i + 1]!)],
});

describe("region scans", () => {
  it("puts a job in the one region its places point at, else the shared file", () => {
    expect(regionFileOf("")).toBe(SHARED);
    expect(regionFileOf("*")).toBe(SHARED);
    expect(regionFileOf("DE g:eu g:europe")).toBe("europe");
    expect(regionFileOf("US g:north_america")).toBe("north_america");
    expect(regionFileOf("US g:americas")).toBe(SHARED);
    expect(regionFileOf("IN")).toBe("south_asia");
    expect(regionFileOf("KZ")).toBe("other");
    expect(regionFilesFor(null)).toBeNull();
    expect(regionFilesFor(["*", "DE", "g:eu"])).toEqual([SHARED, "europe"]);
  });

  it("gives every place list every job and copy the places filter can keep, row for row", () => {
    const scan = syntheticScan(6_000);
    const files = splitScan(scan);
    expect([...files.values()].reduce((sum, part) => sum + part.n, 0)).toBe(scan.n);
    const decoded = new Map([...files].map(([file, part]) => [file, decodeScan(encodeScan(part))]));
    const choices = [
      ...COUNTRY_CODES.map((code) => `c:${code}` as const),
      ...PLACE_GROUPS.map((group) => `g:${group}` as const),
      "g:americas" as const,
    ];
    const byId = new Map(Array.from({ length: scan.n }, (_, i) => [scan.id[i]!, i]));
    const groupRows = new Map<string, number[]>();
    for (let i = 0; i < scan.n; i++) {
      const key = `${scan.board[i]}:${scan.grp[i]}`;
      groupRows.set(key, [...(groupRows.get(key) ?? []), i]);
    }
    // Compared as text and reported together: an assertion per row and place list took half a minute on CI.
    const whole = Array.from({ length: scan.n }, (_, i) => JSON.stringify(rowOf(scan, i)));
    const missed: string[] = [];
    const changed: string[] = [];
    let smaller = 0;
    for (const choice of choices) {
      const accepted = acceptedPlaces(choice)!;
      const wanted = regionFilesFor(accepted)!;
      const merged = mergeScans(wanted.flatMap((file) => decoded.get(file) ?? []));
      if (merged.n < scan.n) smaller++;
      const have = new Set(merged.id);
      expect(have.size).toBe(merged.n);
      const set = new Set(accepted);
      for (let i = 0; i < scan.n; i++) {
        if (!keeps(scan.dicts.places[scan.places[i]!]!, set)) continue;
        for (const row of groupRows.get(`${scan.board[i]}:${scan.grp[i]}`)!)
          if (!have.has(scan.id[row]!)) missed.push(`${choice} misses ${scan.id[row]}`);
      }
      for (let i = 0; i < merged.n; i++)
        if (JSON.stringify(rowOf(merged, i)) !== whole[byId.get(merged.id[i]!)!])
          changed.push(`${choice} changes ${merged.id[i]}`);
    }
    expect(missed).toEqual([]);
    expect(changed).toEqual([]);
    expect(smaller).toBeGreaterThan(choices.length / 2);
  });

  it("names a file for every region and keeps a subset's dictionaries small", () => {
    expect(new Set(REGIONS).size).toBe(REGIONS.length);
    const scan = syntheticScan(500);
    const part = subsetScan(scan, [0, 1, 2]);
    expect(part.n).toBe(3);
    expect(part.dicts.places.length).toBeLessThanOrEqual(4);
    expect(rowOf(part, 2)).toEqual(rowOf(scan, 2));
  });
});
