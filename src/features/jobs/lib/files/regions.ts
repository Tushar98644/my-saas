import { COUNTRY_CODES, placeContains, type PlaceGroup } from "@/features/eligibility/lib/places";
import type { ScanData } from "./format";

// The scan split by region (docs/job-files.md, "Region scans"): at 2 million jobs one scan is about 66 MB to fetch and
// 115 MB in memory, so Matches reads only the regions a person's places reach (match-index.ts fileScored) plus the
// shared file. A job goes to the one region all its place tokens point at; a job with no place, a worldwide one ("*")
// or one whose tokens point at more than one region goes to the shared file, which every reader loads. A reader of a
// place list loads every region any of its tokens points at, so it sees every job the places filter could keep
// (fileScored keeps a job whose places are empty or share a token with the list).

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

const set = (codes: string) => new Set(codes.split(" "));
const OF: [Region, Set<string>][] = [
  // Mexico with the US and Canada: "North America" (often on US remote roles) then stays one region.
  ["north_america", set("US PR GU VI MP AS UM CA MX BM GL PM")],
  [
    "latam",
    set(
      "AR BO BR BZ CL CO CR CU DO EC GT HN HT NI PA PE PY SV UY VE GY SR GF JM TT BS BB AG AI AW BL BQ CW DM FK GD GP KN KY LC MF MQ MS SX TC VC VG GS",
    ),
  ],
  [
    "europe",
    set(
      "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK IS LI NO CH GB AD AL BA BY FO GG GI IM JE MC MD ME MK RS SM UA VA AX SJ XK",
    ),
  ],
  // Its register alone is some 460,000 jobs (parsers/trudvsem.ts): a reader of Europe's doesn't load them.
  ["russia", set("RU")],
  ["middle_east", set("AE BH IL IQ IR JO KW LB OM PS QA SA SY TR YE EG")],
  [
    "africa",
    set(
      "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
    ),
  ],
  ["south_asia", set("IN PK BD LK NP BT MV AF IO")],
  ["east_asia", set("CN HK TW MO JP KR KP MN")],
  [
    "southeast_asia_oceania",
    set(
      "SG MY TH VN PH ID MM KH LA BN TL AU NZ PG FJ NC PF WS TO VU SB KI MH FM PW NR TV CK NU NF TK WF PN CC CX HM AQ BV TF",
    ),
  ],
];

const byCountry = new Map<string, Region>();
for (const [region, codes] of OF) for (const code of codes) byCountry.set(code, region);
// Every country is in exactly one region; any the lists above miss (Central Asia, the Caucasus...) is "other".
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

// The regions a place token points at: one for a country, each region a group's countries are in; null for "*" or a
// token this doesn't know (both read as "everywhere").
export function regionsOfToken(token: string): Region[] | null {
  if (COUNTRY.test(token)) return [regionOfCountry(token)];
  if (token.startsWith("g:")) return regionsOfGroup(token.slice(2));
  return null;
}

// The file a job's places string (scan dicts.places: tokens with spaces) belongs in.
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

// The region files a place list (looking-for.ts acceptedPlaces) needs, shared first; null ("anywhere"): all of them.
// A job is in region R only when every token it has points at R alone, so only the list's one-region tokens can reach
// a region file; "*", groups across regions ("g:emea", "g:apac", "g:americas") and unknown tokens only reach jobs in
// the shared file.
export function regionFilesFor(accepted: readonly string[] | null): RegionFile[] | null {
  if (accepted === null) return null;
  const out = new Set<Region>();
  for (const token of accepted) {
    const regions = regionsOfToken(token);
    if (regions?.length === 1) out.add(regions[0]!);
  }
  return [SHARED, ...REGIONS.filter((region) => out.has(region))];
}

// The rows given, in that order, as a scan of their own with only the dictionary entries they use.
export function subsetScan(scan: ScanData, rows: ArrayLike<number>): ScanData {
  const n = rows.length;
  const remap = (dict: string[], column: Int32Array) => {
    const index = new Map<number, number>([[0, 0]]);
    const list = [dict[0] ?? ""];
    const out = new Int32Array(n);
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
    return { list, out };
  };
  let skillCount = 0;
  for (let i = 0; i < n; i++) {
    const row = rows[i]!;
    skillCount += scan.skillAt[row + 1]! - scan.skillAt[row]!;
  }
  const company = remap(scan.dicts.company, scan.company);
  const places = remap(scan.dicts.places, scan.places);
  const location = remap(scan.dicts.location, scan.location);
  const pick = <T extends Float64Array | Float32Array | Uint16Array | Int32Array>(
    column: T,
    out: T,
  ): T => {
    for (let i = 0; i < n; i++) out[i] = column[rows[i]!]!;
    return out;
  };
  const skillAt = new Uint32Array(n + 1);
  const skills = new Uint16Array(skillCount);
  let at = 0;
  for (let i = 0; i < n; i++) {
    const row = rows[i]!;
    skillAt[i] = at;
    for (let k = scan.skillAt[row]!, end = scan.skillAt[row + 1]!; k < end; k++)
      skills[at++] = scan.skills[k]!;
  }
  skillAt[n] = at;
  return {
    n,
    dicts: { company: company.list, places: places.list, location: location.list },
    id: pick(scan.id, new Float64Array(n)),
    board: pick(scan.board, new Uint16Array(n)),
    posted: pick(scan.posted, new Int32Array(n)),
    facts: pick(scan.facts, new Int32Array(n)),
    occ: pick(scan.occ, new Int32Array(n)),
    city: pick(scan.city, new Int32Array(n)),
    grp: pick(scan.grp, new Int32Array(n)),
    urlHash: pick(scan.urlHash, new Int32Array(n)),
    company: company.out,
    places: places.out,
    location: location.out,
    skillAt,
    skills,
    payMin: pick(scan.payMin, new Float32Array(n)),
    payMax: pick(scan.payMax, new Float32Array(n)),
    payCode: pick(scan.payCode, new Uint16Array(n)),
    ...(scan.rep ? { rep: pick(scan.rep, new Int32Array(n)) } : {}),
  };
}

// Each region file's rows of a whole scan, in id order (the scan's own order). An opening and its copies (one board
// and group) stay in one file, so copiesOf finds them all in any region set that holds the opening: a group whose rows
// point at different files goes to the shared one.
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

// Several region scans as one, part after part (not in id order: read.ts indexOf copes), dictionaries joined.
export function mergeScans(scans: readonly ScanData[]): ScanData {
  if (scans.length === 1) return scans[0]!;
  const n = scans.reduce((sum, scan) => sum + scan.n, 0);
  const skillCount = scans.reduce((sum, scan) => sum + scan.skills.length, 0);
  const joined: ScanData = {
    n,
    dicts: { company: [], places: [], location: [] },
    id: new Float64Array(n),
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
    skills: new Uint16Array(skillCount),
    payMin: new Float32Array(n),
    payMax: new Float32Array(n),
    payCode: new Uint16Array(n),
    ...(scans.some((scan) => scan.rep) ? { rep: new Int32Array(n) } : {}),
  };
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
    for (const name of [
      "id",
      "board",
      "posted",
      "facts",
      "occ",
      "city",
      "grp",
      "urlHash",
      "payMin",
      "payMax",
      "payCode",
    ] as const)
      joined[name].set(scan[name] as never, row);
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
