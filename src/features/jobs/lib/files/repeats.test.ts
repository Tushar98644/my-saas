import { describe, expect, it } from "vitest";
import { listingId } from "@/features/jobs/lib/feed/codes";
import { decodeScan, encodeScan, type ScanData } from "./format";
import { foldedIds, repeatGroups } from "./repeats";

const job = (board: number, ext: string, title: string, location: string, company = "") => ({
  id: listingId(board, ext),
  title,
  location,
  company,
});

describe("repeat groups", () => {
  it("numbers a title posted in more places of one board, from 1, and leaves single posts at 0", () => {
    const groups = repeatGroups([
      job(1, "a", "Dental Assistant", "Seekonk, MA"),
      job(1, "b", "Dental Assistant - Quincy", "Quincy, MA"),
      job(1, "c", "Hygienist", "Derry, NH"),
      job(2, "d", "Dental Assistant", "Seekonk, MA"),
      job(1, "e", "Hygienist", "Salem, NH"),
      job(1, "f", "Office Manager", "Derry, NH"),
    ]);
    expect([...groups]).toEqual([1, 1, 2, 0, 2, 0]);
  });

  it("keeps companies on one board apart", () => {
    const groups = repeatGroups([
      job(9, "a", "Nurse", "Austin, TX", "Clinic A"),
      job(9, "b", "Nurse", "Dallas, TX", "Clinic B"),
    ]);
    expect([...groups]).toEqual([0, 0]);
  });

  it("survives the scan file, and an old scan without it reads as no repeats", () => {
    const n = 4;
    const scan = {
      n,
      dicts: { company: [""], places: [""], location: [""] },
      id: Float64Array.from([1, 2, 3, 4]),
      board: new Uint16Array(n),
      posted: new Int32Array(n),
      facts: new Int32Array(n),
      occ: new Int32Array(n),
      city: new Int32Array(n),
      grp: new Int32Array(n),
      urlHash: new Int32Array(n),
      company: new Int32Array(n),
      places: new Int32Array(n),
      location: new Int32Array(n),
      skillAt: new Uint32Array(n + 1),
      skills: new Uint16Array(0),
      payMin: new Float32Array(n),
      payMax: new Float32Array(n),
      payCode: new Uint16Array(n),
    } satisfies ScanData;
    expect([...decodeScan(encodeScan(scan)).rep!]).toEqual([0, 0, 0, 0]);
    expect([
      ...decodeScan(encodeScan({ ...scan, rep: Int32Array.from([1, 0, 1, 0]) })).rep!,
    ]).toEqual([1, 0, 1, 0]);
  });

  // The cost in the scan file: 100,000 jobs, a fifth of them in groups of 2 to 5 (the board's share of repeats).
  it("adds little to the scan file", () => {
    const n = 100_000;
    const rep = new Int32Array(n);
    let group = 0;
    for (let i = 0; i < n;) {
      if (i % 10 < 2) {
        const size = 2 + (i % 4);
        group++;
        for (let k = 0; k < size && i < n; k++, i++) rep[i] = group;
      } else i++;
    }
    const scan: ScanData = {
      n,
      dicts: { company: [""], places: [""], location: [""] },
      id: Float64Array.from({ length: n }, (_, i) => i * 37),
      board: new Uint16Array(n),
      posted: Int32Array.from({ length: n }, (_, i) => 29_000_000 + i),
      facts: new Int32Array(n),
      occ: new Int32Array(n),
      city: new Int32Array(n),
      grp: new Int32Array(n),
      urlHash: new Int32Array(n),
      company: new Int32Array(n),
      places: new Int32Array(n),
      location: new Int32Array(n),
      skillAt: new Uint32Array(n + 1),
      skills: new Uint16Array(0),
      payMin: new Float32Array(n),
      payMax: new Float32Array(n),
      payCode: new Uint16Array(n),
    };
    const extra = encodeScan({ ...scan, rep }, 5).byteLength - encodeScan(scan, 5).byteLength;
    console.info(`repeat column: ${extra} bytes for ${n} jobs`);
    expect(extra / n).toBeLessThan(1);
  });

  it("leaves out what the board folds: older posts with the same pay or none, among the rows it lists", () => {
    const scan = {
      id: Float64Array.from([11, 12, 13, 14, 15, 16]),
      rep: Int32Array.from([1, 1, 1, 0, 2, 2]),
      posted: Int32Array.from([5, 9, 7, 8, 3, 4]),
      payCode: Uint16Array.from([0, 1, 1, 0, 0, 0]),
      payMin: Float32Array.from([0, 50, 60, 0, 0, 0]),
      payMax: Float32Array.from([0, 70, 80, 0, 0, 0]),
    };
    // 12 leads its group, 13 pays something else, 11 says no pay; 16 leads the other group.
    expect(foldedIds(scan, () => true)).toEqual([11, 15]);
    expect(foldedIds(scan, (row) => row !== 5)).toEqual([11]);
    expect(foldedIds({ ...scan, rep: undefined }, () => true)).toEqual([]);
  });
});
