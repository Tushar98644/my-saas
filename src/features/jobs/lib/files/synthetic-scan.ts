import type { ScanData } from "./format";

// For the tests of the split scans.

// A fixed seed: a scan of openings and their copies with every kind of place string.
let state = 0x2545f491;
const random = () => {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 2 ** 32;
};
export const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;

export function syntheticScan(n: number): ScanData {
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

export const rowOf = (scan: ScanData, i: number) => ({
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
