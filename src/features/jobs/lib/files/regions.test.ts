import { describe, expect, it } from "vitest";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { acceptedPlaces } from "@/features/jobs/lib/match/looking-for";
import { PLACE_GROUPS } from "@/features/jobs/lib/types";
import { decodeScan, encodeScan } from "./format";
import {
  mergeScans,
  regionFileOf,
  regionFilesFor,
  REGIONS,
  SHARED,
  splitScan,
  subsetScan,
} from "./regions";
import { rowOf, syntheticScan } from "./synthetic-scan";

// What match-index.ts fileScored's places test keeps.
const keeps = (pl: string, accepted: Set<string>) =>
  pl === "" || accepted.has(pl) || pl.split(" ").some((word) => accepted.has(word));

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
