import COUNTRIES from "@/data/places/regions.json";
import { COUNTRY_CODES, placeContains, type PlaceGroup } from "@/features/eligibility/lib/places";
import { emptyScan, PLAIN_COLUMNS, type ScanData } from "./format";

// A job whose places point at more than one region, or at none, goes to the shared file.

export const REGIONS = [
  "north_america",
  "latam",
  "europe",
  "middle_east",
  "africa",
  "south_asia",
  "east_asia",
  "southeast_asia_oceania",
  "other",
  "russia",
] as const;
export type Region = (typeof REGIONS)[number];
export const SHARED = "shared";
export type RegionFile = Region | typeof SHARED;

// Russia is its own region: its register is some 460,000 jobs a reader of Europe's doesn't load.
const byCountry = new Map<string, Region>();
for (const [region, codes] of Object.entries(COUNTRIES))
  for (const code of codes.split(" ")) byCountry.set(code, region as Region);
export const regionOfCountry = (code: string): Region => byCountry.get(code) ?? "other";

const groupRegions = new Map<string, Region[]>();
function regionsOfGroup(group: string): Region[] | null {
  const known = groupRegions.get(group);
  if (known) return known;
  // Without Russia, or "Europe" would point at two regions and its jobs go to the shared file.
  const members = COUNTRY_CODES.filter(
    (code) => code !== "RU" && placeContains({ kind: "group", group: group as PlaceGroup }, code),
  );
  if (members.length === 0) return null;
  const regions = [...new Set(members.map(regionOfCountry))].sort();
  groupRegions.set(group, regions);
  return regions;
}

const COUNTRY = /^[A-Z]{2}$/;

// Null for "*" or an unknown token: both read as "everywhere".
export function regionsOfToken(token: string): Region[] | null {
  if (COUNTRY.test(token)) return [regionOfCountry(token)];
  if (token.startsWith("g:")) return regionsOfGroup(token.slice(2));
  return null;
}

export function regionFileOf(places: string): RegionFile {
  const tokens = places.split(" ").filter(Boolean);
  if (tokens.length === 0) return SHARED;
  let only: Region | null = null;
  for (const token of tokens) {
    const regions = regionsOfToken(token);
    if (!regions || regions.length !== 1) return SHARED;
    if (only && only !== regions[0]) return SHARED;
    only = regions[0]!;
  }
  return only ?? SHARED;
}

// A job is in a region file only when all its tokens point there, so only one-region tokens count.
export function regionFilesFor(accepted: readonly string[] | null): RegionFile[] | null {
  if (accepted === null) return null;
  const out = new Set<Region>();
  for (const token of accepted) {
    const regions = regionsOfToken(token);
    if (regions?.length === 1) out.add(regions[0]!);
  }
  return [SHARED, ...REGIONS.filter((region) => out.has(region))];
}

export function subsetScan(scan: ScanData, rows: ArrayLike<number>): ScanData {
  const n = rows.length;
  const remap = (dict: string[], column: Int32Array, out: Int32Array) => {
    const index = new Map<number, number>([[0, 0]]);
    const list = [dict[0] ?? ""];
    for (let i = 0; i < n; i++) {
      const old = column[rows[i]!]!;
      let now = index.get(old);
      if (now === undefined) {
        now = list.length;
        index.set(old, now);
        list.push(dict[old]!);
      }
      out[i] = now;
    }
    return list;
  };
  let skillCount = 0;
  for (let i = 0; i < n; i++) {
    const row = rows[i]!;
    skillCount += scan.skillAt[row + 1]! - scan.skillAt[row]!;
  }
  const out = emptyScan(n, skillCount, Boolean(scan.rep));
  out.dicts = {
    company: remap(scan.dicts.company, scan.company, out.company),
    places: remap(scan.dicts.places, scan.places, out.places),
    location: remap(scan.dicts.location, scan.location, out.location),
  };
  for (const name of scan.rep ? ([...PLAIN_COLUMNS, "rep"] as const) : PLAIN_COLUMNS) {
    const from = scan[name]!;
    const to = out[name]!;
    for (let i = 0; i < n; i++) to[i] = from[rows[i]!]!;
  }
  let at = 0;
  for (let i = 0; i < n; i++) {
    const row = rows[i]!;
    out.skillAt[i] = at;
    for (let k = scan.skillAt[row]!, end = scan.skillAt[row + 1]!; k < end; k++)
      out.skills[at++] = scan.skills[k]!;
  }
  out.skillAt[n] = at;
  return out;
}

// An opening and its copies stay in one file, so copiesOf finds them all in any region set.
export function splitScan(scan: ScanData): Map<RegionFile, ScanData> {
  const fileOfPlace = scan.dicts.places.map(regionFileOf);
  const groupFile = new Map<string, RegionFile>();
  const keyOf = (i: number) => `${scan.board[i]}:${scan.grp[i]}`;
  for (let i = 0; i < scan.n; i++) {
    const own = fileOfPlace[scan.places[i]!]!;
    const key = keyOf(i);
    const known = groupFile.get(key);
    groupFile.set(key, known === undefined || known === own ? own : SHARED);
  }
  const rows = new Map<RegionFile, number[]>();
  for (let i = 0; i < scan.n; i++) {
    const file = groupFile.get(keyOf(i))!;
    const list = rows.get(file);
    if (list) list.push(i);
    else rows.set(file, [i]);
  }
  return new Map([...rows].map(([file, list]) => [file, subsetScan(scan, list)]));
}

// Not in id order: read.ts indexOf copes.
export function mergeScans(scans: readonly ScanData[]): ScanData {
  if (scans.length === 1) return scans[0]!;
  const n = scans.reduce((sum, scan) => sum + scan.n, 0);
  const skillCount = scans.reduce((sum, scan) => sum + scan.skills.length, 0);
  const joined = emptyScan(
    n,
    skillCount,
    scans.some((scan) => scan.rep),
  );
  let row = 0;
  let skillAt = 0;
  for (const scan of scans) {
    const base = {
      company: joined.dicts.company.length,
      places: joined.dicts.places.length,
      location: joined.dicts.location.length,
    };
    joined.dicts.company.push(...scan.dicts.company);
    joined.dicts.places.push(...scan.dicts.places);
    joined.dicts.location.push(...scan.dicts.location);
    for (const name of PLAIN_COLUMNS) joined[name].set(scan[name] as never, row);
    if (joined.rep && scan.rep) joined.rep.set(scan.rep, row);
    for (let i = 0; i < scan.n; i++) {
      joined.company[row + i] = scan.company[i]! + base.company;
      joined.places[row + i] = scan.places[i]! + base.places;
      joined.location[row + i] = scan.location[i]! + base.location;
      joined.skillAt[row + i] = scan.skillAt[i]! + skillAt;
    }
    joined.skills.set(scan.skills, skillAt);
    row += scan.n;
    skillAt += scan.skills.length;
  }
  joined.skillAt[n] = skillAt;
  return joined;
}
