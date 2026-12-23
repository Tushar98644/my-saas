import type { Db } from "@/db/client";
import { logoIndex, logoOf } from "@/features/companies/lib/facts/logos";
import { companyDetails } from "@/features/companies/lib/facts/read";
import type {
  CompanyAbout,
  LockedFounders,
  OpenFounders,
} from "@/features/companies/lib/facts/types";
import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { fromMinutes, toMinutes } from "@/features/jobs/lib/store/codes";
import { currencyOfCode, currencyPart } from "@/features/jobs/lib/facts/pay";
import { plainName } from "@/features/jobs/lib/companies/public-pages";
import { SENIORITIES, type EmploymentType, type Seniority } from "@/features/jobs/lib/types";
import { foldCase } from "@/features/tailor/lib/tokens";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { boardData } from "./data";
import {
  byJobs,
  GROUP_NAMES,
  kindCode,
  type KindGroup,
  kindsIn,
  WORK_KINDS,
  type WorkKind,
} from "./kinds";
import { currencyCounts, median, quantile, sortedYearly } from "./pay";
import {
  COMPANIES_MAX_PAGE,
  COMPANIES_PAGE_SIZE,
  COMPANY_SIZES,
  WORKPLACES,
  type CompaniesQuery,
  type CompanySize,
  type Workplace,
} from "./query";
import {
  DIM,
  failsOf,
  preparedFor,
  roleFacet,
  TOP_COUNTRIES,
  typeBits,
  typeFacet,
  type Prepared,
  oldestShown,
} from "./search";

const POSTED_DAYS = 30;

// The board's companies (GET /api/board/companies, /api/board/companies/[slug]): one entry per company slug, from
// the same open jobs the board lists. Per company, worked out once per run (and hour): its open jobs (newest first),
// counts and name, and (on the first company page) a small signature of top skills and occupations for similar
// companies; each answer then reads only its page's companies. What the company does and who founded it
// come from the company files (src/features/companies/lib/facts), never from a visit.

export type CompanySummary = {
  slug: string;
  name: string;
  logo: string | null;
  jobs: number;
  newThisWeek: number;
  countries: number;
  // Up to 3 cities (or countries, for jobs with no city) with the most jobs, most first.
  topPlaces: string[];
  levels: Partial<Record<Seniority, number>>;
  remoteShare: number;
  latestPostedAt: string;
  // The kinds of work most of these jobs are, up to 2, most first.
  roles: WorkKind[];
  // All its jobs' usual yearly pay, as its own page says it (companyPay).
  pay: { currency: string; median: number } | null;
  startup: boolean;
};

// How many companies each choice would list, with every other filter on (not its own).
export type CompanyFacets = {
  role: Partial<Record<WorkKind, number>>;
  // A company that hires for two kinds of a group counts once.
  roleGroup: Record<KindGroup, number>;
  workplace: Record<Workplace, number>;
  country: { code: string; n: number }[];
  level: Partial<Record<Seniority, number>>;
  type: Partial<Record<EmploymentType, number>>;
  size: Record<CompanySize, number>;
  // Companies with a job posted in the last 7 days.
  week: number;
  startup: number;
  pay: number;
  visa: number;
};

export type CompaniesResponse = {
  total: number;
  page: number;
  pages: number;
  companies: CompanySummary[];
  // On page 1 only.
  facets?: CompanyFacets;
};

export type CompanyPlace = { name: string; country: string; count: number };

export type CompanyDetail = {
  slug: string;
  name: string;
  logo: string | null;
  jobs: number;
  newThisWeek: number;
  countries: number;
  places: CompanyPlace[];
  levels: Partial<Record<Seniority, number>>;
  workplaces: Record<Workplace, number>;
  // Jobs posted on each of the last 30 UTC days, oldest first.
  postedByDay: number[];
  similar: { slug: string; name: string; logo: string | null; jobs: number }[];
  // New jobs in the last 30 days (postedByDay's sum), and the share that is remote (0..1).
  new30: number;
  remoteShare: number;
  // What `places` lists: cities when most jobs name one, else countries.
  placesAre: "cities" | "countries";
  // Yearly pay of its jobs posting pay in its main currency (on-target earnings and outliers left out), when
  // COMPANY_PAY_MIN_N or more do.
  pay: { currency: string; n: number; median: number; p25: number; p75: number } | null;
  // Its description, website, founding year, headquarters, industry and size, where a source gives them.
  about?: CompanyAbout;
  // How many founders we know, for everyone (this answer is cached for all); their names are Pro's
  // (boardFounders). Absent when we know none.
  founders?: LockedFounders;
};

export const COMPANY_PAY_MIN_N = 10;

const TOP_PLACES = 3;
const TOP_ROLES = 2;
const DETAIL_PLACES = 12;
const SIMILAR = 6;
const SIG_SKILLS = 8;
const SIG_OCCS = 3;
// A company's signature reads its newest jobs only, so a big employer costs no more than this.
const SIG_ROWS = 200;
const NONE = -1;

export type CompanyIndex = {
  prep: Prepared;
  builtAt: number;
  // Per slug (prep.slugs index): open jobs, those posted in the last 7 days, newest posted (minutes).
  jobs: Uint32Array;
  week: Uint32Array;
  latest: Int32Array;
  // Slug g's open jobs (scan rows, newest first) are rows[rowsAt[g] .. rowsAt[g + 1]).
  rowsAt: Uint32Array;
  rows: Int32Array;
  names: string[];
  // Folded names and their words, for q.
  folded: string[];
  // Slugs with open jobs, by sort; "new": most posted this week, then newest posting.
  byJobs: Int32Array;
  byName: Int32Array;
  byNew: Int32Array;
};

// Top skills and occupations per slug (NONE padded), and the slugs that list each, for similar companies. Built on
// the first company page asked for in a run (lists never need it), as it reads every company's jobs.
type SimilarIndex = {
  sigSkills: Int32Array;
  sigOccs: Int32Array;
  bySkill: Map<number, Int32Array>;
  byOcc: Map<number, Int32Array>;
};

// The k keys with the largest counts (smaller key on a tie), into out[at .. at + k).
function topKeys(
  keys: readonly number[],
  count: (key: number) => number,
  k: number,
  out: Int32Array,
  at: number,
): void {
  const counts = new Array<number>(k).fill(0);
  let size = 0;
  for (const key of keys) {
    const c = count(key);
    if (size === k && (c < counts[k - 1]! || (c === counts[k - 1]! && key > out[at + k - 1]!)))
      continue;
    let i = size < k ? size++ : k - 1;
    while (i > 0 && (c > counts[i - 1]! || (c === counts[i - 1]! && key < out[at + i - 1]!))) {
      counts[i] = counts[i - 1]!;
      out[at + i] = out[at + i - 1]!;
      i--;
    }
    counts[i] = c;
    out[at + i] = key;
  }
}

function invert(sig: Int32Array, width: number): Map<number, Int32Array> {
  const lists = new Map<number, number[]>();
  for (let at = 0; at < sig.length; at++) {
    const key = sig[at]!;
    if (key === NONE) continue;
    let list = lists.get(key);
    if (!list) lists.set(key, (list = []));
    list.push(Math.floor(at / width));
  }
  return new Map([...lists].map(([key, list]) => [key, Int32Array.from(list)]));
}

export function buildCompanyIndex(prep: Prepared, now: number): CompanyIndex {
  const { scan } = prep.data;
  const groups = prep.slugs.length;
  const fresh = oldestShown(prep.data);
  const weekCut = toMinutes(now - 7 * DAY_MS);
  const jobs = new Uint32Array(groups);
  const week = new Uint32Array(groups);
  const latest = new Int32Array(groups);
  // Jobs per companyList entry, to name each slug after its most used spelling.
  const perEntry = new Uint32Array(prep.companyList.length);
  const groupOf = (row: number) => {
    const c = prep.companyOf[row]!;
    return c < 0 ? NONE : prep.slugOf[c]!;
  };
  let open = 0;
  const { order } = prep;
  for (let k = 0; k < order.length; k++) {
    const i = order[k]!;
    const p = scan.posted[i]!;
    if (p < fresh) break;
    const g = groupOf(i);
    if (g === NONE) continue;
    perEntry[prep.companyOf[i]!]!++;
    if (jobs[g]!++ === 0) latest[g] = p;
    if (p >= weekCut) week[g]!++;
    open = k + 1;
  }
  const rowsAt = new Uint32Array(groups + 1);
  for (let g = 0; g < groups; g++) rowsAt[g + 1] = rowsAt[g]! + jobs[g]!;
  const rows = new Int32Array(rowsAt[groups]!);
  const fill = rowsAt.slice(0, groups);
  for (let k = 0; k < open; k++) {
    const i = order[k]!;
    const g = groupOf(i);
    if (g !== NONE) rows[fill[g]!++] = i;
  }

  const best = new Int32Array(groups).fill(NONE);
  for (let c = 0; c < perEntry.length; c++) {
    const g = prep.slugOf[c]!;
    if (g === NONE || perEntry[c] === 0) continue;
    if (best[g] === NONE || perEntry[c]! > perEntry[best[g]!]!) best[g] = c;
  }
  const names = Array.from(best, (c) => (c === NONE ? "" : plainName(prep.companyList[c]!.name)));
  const folded = names.map((name) => foldCase(name).replace(/\s+/g, " ").trim());

  const withJobs: number[] = [];
  for (let g = 0; g < groups; g++) if (jobs[g]! > 0) withJobs.push(g);
  const byJobs = Int32Array.from(withJobs).sort((a, b) => jobs[b]! - jobs[a]! || a - b);
  const byName = Int32Array.from(withJobs).sort((a, b) =>
    folded[a]! < folded[b]! ? -1 : folded[a]! > folded[b]! ? 1 : a - b,
  );
  const byNew = Int32Array.from(withJobs).sort(
    (a, b) => week[b]! - week[a]! || latest[b]! - latest[a]! || a - b,
  );
  return {
    prep,
    builtAt: now,
    jobs,
    week,
    latest,
    rowsAt,
    rows,
    names,
    folded,
    byJobs,
    byName,
    byNew,
  };
}

function buildSimilarIndex(ix: CompanyIndex): SimilarIndex {
  const { scan } = ix.prep.data;
  const { jobs, rows, rowsAt } = ix;
  const groups = jobs.length;
  // Signatures: each company's most common skills and occupations among its open jobs.
  const sigSkills = new Int32Array(groups * SIG_SKILLS).fill(NONE);
  const sigOccs = new Int32Array(groups * SIG_OCCS).fill(NONE);
  const skillCounts = new Uint32Array(1 << 16);
  const skillsSeen: number[] = [];
  const occCounts = new Map<number, number>();
  const occOf = (occ: number) => occCounts.get(occ)!;
  const skillOf = (skill: number) => skillCounts[skill]!;
  for (let g = 0; g < groups; g++) {
    if (jobs[g] === 0) continue;
    skillsSeen.length = 0;
    occCounts.clear();
    const last = Math.min(rowsAt[g + 1]!, rowsAt[g]! + SIG_ROWS);
    for (let r = rowsAt[g]!; r < last; r++) {
      const i = rows[r]!;
      for (let s = scan.skillAt[i]!; s < scan.skillAt[i + 1]!; s++) {
        const skill = scan.skills[s]!;
        if (skillCounts[skill]!++ === 0) skillsSeen.push(skill);
      }
      const occ = scan.occ[i]!;
      if (occ > 0) occCounts.set(occ, (occCounts.get(occ) ?? 0) + 1);
    }
    topKeys(skillsSeen, skillOf, SIG_SKILLS, sigSkills, g * SIG_SKILLS);
    topKeys([...occCounts.keys()], occOf, SIG_OCCS, sigOccs, g * SIG_OCCS);
    for (const skill of skillsSeen) skillCounts[skill] = 0;
  }
  return {
    sigSkills,
    sigOccs,
    bySkill: invert(sigSkills, SIG_SKILLS),
    byOcc: invert(sigOccs, SIG_OCCS),
  };
}

let index: { version: string; value: CompanyIndex } | null = null;
let similarIndex: { version: string; value: SimilarIndex } | null = null;

// Once per run (or database load) per instance, and again after an hour so "this week" stays current.
export function companyIndexFor(prep: Prepared, now: number): CompanyIndex {
  if (index?.version !== prep.data.version || now - index.value.builtAt >= HOUR_MS)
    index = { version: prep.data.version, value: buildCompanyIndex(prep, now) };
  return index.value;
}

function similarIndexFor(ix: CompanyIndex): SimilarIndex {
  if (similarIndex?.version !== ix.prep.data.version)
    similarIndex = { version: ix.prep.data.version, value: buildSimilarIndex(ix) };
  return similarIndex.value;
}

// ---- Shapes.

// Whether a job (scan row) counts; null when every job does.
type JobTest = ((row: number) => boolean) | null;

// A row's place: its city (GeoNames id, positive) or else its country (-(index + 1)); 0 for neither.
function placeKey(prep: Prepared, row: number): number {
  const city = prep.data.scan.city[row]!;
  if (city > 0 && cityById(city)) return city;
  const country = prep.country[row]!;
  return country >= 0 ? -(country + 1) : 0;
}

function placeOfKey(key: number): { name: string; country: string } | null {
  if (key > 0) {
    const city = cityById(key);
    return city ? { name: city.name, country: city.country } : null;
  }
  const code = COUNTRY_CODES[-key - 1];
  return code ? { name: countryName(code), country: code } : null;
}

type Tally = {
  jobs: number;
  week: number;
  latest: number;
  countries: Set<number>;
  places: Map<number, number>;
  // Jobs per country (placeOfKey's country keys), for "Where they hire" when few jobs name a city.
  byCountry: Map<number, number>;
  levels: number[];
  workplaces: number[];
  days: number[];
  // Jobs per kind of work, by its code (kinds.ts kindCode).
  families: number[];
  startup: boolean;
};

function countCountry(out: Tally, prep: Prepared, row: number): void {
  const country = prep.country[row]!;
  if (country < 0) return;
  const key = -(country + 1);
  out.byCountry.set(key, (out.byCountry.get(key) ?? 0) + 1);
}

// One company's open jobs, counted (only those that pass the test, when given).
function tally(ix: CompanyIndex, g: number, test: JobTest, now: number): Tally {
  const { prep } = ix;
  const { scan } = prep.data;
  const weekCut = toMinutes(now - 7 * DAY_MS);
  const today = Math.floor(now / DAY_MS);
  const out: Tally = {
    jobs: 0,
    week: 0,
    latest: 0,
    countries: new Set(),
    places: new Map(),
    byCountry: new Map(),
    levels: new Array<number>(8).fill(0),
    workplaces: [0, 0, 0, 0],
    days: new Array<number>(POSTED_DAYS).fill(0),
    families: new Array<number>(32).fill(0),
    startup: false,
  };
  // A job posted in more places counts once, as the board lists it (search.ts folds repeats).
  const reps = new Set<number>();
  for (let r = ix.rowsAt[g]!; r < ix.rowsAt[g + 1]!; r++) {
    const i = ix.rows[r]!;
    if (test && !test(i)) continue;
    const group = scan.rep?.[i] ?? 0;
    if (group !== 0) {
      if (reps.has(group)) {
        const key = placeKey(prep, i);
        if (key !== 0) out.places.set(key, (out.places.get(key) ?? 0) + 1);
        countCountry(out, prep, i);
        continue;
      }
      reps.add(group);
    }
    const p = scan.posted[i]!;
    if (out.jobs++ === 0) out.latest = p;
    if (p >= weekCut) out.week++;
    if (prep.country[i]! >= 0) out.countries.add(prep.country[i]!);
    countCountry(out, prep, i);
    const key = placeKey(prep, i);
    if (key !== 0) out.places.set(key, (out.places.get(key) ?? 0) + 1);
    out.levels[prep.level[i]!]!++;
    out.workplaces[prep.workplace[i]!]!++;
    out.families[prep.kind[i]!]!++;
    if (prep.startup[i] === 1) out.startup = true;
    const day = POSTED_DAYS - 1 - (today - Math.floor((p * 60_000) / DAY_MS));
    if (day >= 0 && day < POSTED_DAYS) out.days[day]!++;
  }
  return out;
}

function levelsOf(counts: readonly number[]): Partial<Record<Seniority, number>> {
  const out: Partial<Record<Seniority, number>> = {};
  SENIORITIES.forEach((value, code) => {
    if (counts[code]! > 0) out[value] = counts[code]!;
  });
  return out;
}

function topPlacesOf(places: Map<number, number>, k: number): CompanyPlace[] {
  return [...places]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .flatMap(([key, count]) => {
      const place = placeOfKey(key);
      return place ? [{ ...place, count }] : [];
    })
    .slice(0, k);
}

// The k kinds of work with the most jobs.
function topRoles(families: readonly number[], k: number): WorkKind[] {
  const counts = roleFacet(families);
  return WORK_KINDS.filter((value) => value !== "other" && counts[value])
    .sort(byJobs(counts))
    .slice(0, k);
}

function summaryOf(ix: CompanyIndex, g: number, test: JobTest, now: number): CompanySummary {
  const t = tally(ix, g, test, now);
  const pay = companyPay(ix, g);
  return {
    slug: ix.prep.slugs[g]!,
    name: ix.names[g]!,
    logo: logoOf(ix.prep.slugs[g]!),
    jobs: t.jobs,
    newThisWeek: t.week,
    countries: t.countries.size,
    topPlaces: topPlacesOf(t.places, TOP_PLACES).map((place) => place.name),
    levels: levelsOf(t.levels),
    remoteShare: t.jobs > 0 ? Math.round((t.workplaces[1]! / t.jobs) * 1000) / 1000 : 0,
    latestPostedAt: new Date(fromMinutes(t.latest)).toISOString(),
    roles: topRoles(t.families, TOP_ROLES),
    pay: pay && { currency: pay.currency, median: pay.median },
    startup: t.startup,
  };
}

// q: the name starts with it, or one of its words does ("bank" finds "Deutsche Bank" and "Bankwell").
function nameTest(q: string): ((folded: string) => boolean) | null {
  const want = foldCase(q).replace(/\s+/g, " ").trim();
  if (!want) return null;
  const inside = ` ${want}`;
  return (folded) => folded.startsWith(want) || folded.includes(inside);
}

// Each group of kinds as the bits of its kinds (addBits).
const GROUP_BITS = GROUP_NAMES.map((group) =>
  kindsIn(group).reduce((bits, kind) => bits | (1 << kindCode(kind)), 0),
);
const sizeOf = (jobs: number): number => (jobs <= 10 ? 0 : jobs <= 50 ? 1 : jobs <= 200 ? 2 : 3);

type Matches = { jobs: Uint32Array; week: Uint32Array; latest: Int32Array; facets: CompanyFacets };

// One pass over the open jobs: what each company has that passes the filters, and each filter's counts of companies
// (a company counts for a choice when one of its jobs passes every other filter).
function matchCompanies(
  ix: CompanyIndex,
  query: CompaniesQuery,
  named: ((folded: string) => boolean) | null,
  now: number,
): Matches {
  const { prep } = ix;
  const { posted, payCode } = prep.data.scan;
  const weekCut = toMinutes(now - 7 * DAY_MS);
  const fails = failsOf(prep, query, now);
  const sizes = new Set(query.size.map((value) => COMPANY_SIZES.indexOf(value)));
  const groups = ix.jobs.length;
  const jobs = new Uint32Array(groups);
  const week = new Uint32Array(groups);
  const latest = new Int32Array(groups);
  const levels = new Array<number>(32).fill(0);
  const works = new Array<number>(32).fill(0);
  const types = new Array<number>(32).fill(0);
  const roles = new Array<number>(32).fill(0);
  const perGroup = GROUP_BITS.map(() => 0);
  const perSize = [0, 0, 0, 0];
  const perCountry = new Uint32Array(COUNTRY_CODES.length);
  // The company that last counted for a country, so each counts once.
  const countrySeen = new Int32Array(COUNTRY_CODES.length).fill(NONE);
  const flags = { week: 0, startup: 0, pay: 0, visa: 0 };
  const addBits = (bits: number, out: number[]) => {
    for (let rest = bits; rest !== 0; rest &= rest - 1) out[31 - Math.clz32(rest & -rest)]!++;
  };
  for (let g = 0; g < groups; g++) {
    if (ix.jobs[g] === 0 || (named && !named(ix.folded[g]!))) continue;
    const size = sizeOf(ix.jobs[g]!);
    const sized = sizes.size === 0 || sizes.has(size);
    let level = 0;
    let work = 0;
    let type = 0;
    let role = 0;
    let inWeek = false;
    let startup = false;
    let pay = false;
    let visa = false;
    let any = false;
    for (let r = ix.rowsAt[g]!; r < ix.rowsAt[g + 1]!; r++) {
      const i = ix.rows[r]!;
      const bits = fails(i);
      if (bits === 0) {
        any = true;
        // Only its size is wrong: it still counts for its own size's choice.
        if (!sized) break;
        if (jobs[g]!++ === 0) latest[g] = posted[i]!;
        if (posted[i]! >= weekCut) week[g]!++;
      } else if (!sized || (bits & (bits - 1)) !== 0) continue;
      if (bits === 0 || bits === DIM.level) level |= 1 << prep.level[i]!;
      if (bits === 0 || bits === DIM.workplace) work |= 1 << prep.workplace[i]!;
      if (bits === 0 || bits === DIM.type) type |= typeBits(prep.type[i]!);
      if (bits === 0 || bits === DIM.role) role |= 1 << prep.kind[i]!;
      if (bits === 0 || bits === DIM.posted) inWeek ||= posted[i]! >= weekCut;
      if (bits === 0 || bits === DIM.startup) startup ||= prep.startup[i] === 1;
      if (bits === 0 || bits === DIM.pay) pay ||= payCode[i] !== 0;
      if (bits === 0 || bits === DIM.visa) visa ||= prep.visa[i] === 1;
      if (bits === 0 || bits === DIM.country) {
        const country = prep.country[i]!;
        if (country >= 0 && countrySeen[country] !== g) {
          countrySeen[country] = g;
          perCountry[country]!++;
        }
      }
    }
    if (any) perSize[size]!++;
    addBits(level, levels);
    addBits(work, works);
    addBits(type, types);
    addBits(role, roles);
    GROUP_BITS.forEach((bits, at) => (role & bits) !== 0 && perGroup[at]!++);
    if (inWeek) flags.week++;
    if (startup) flags.startup++;
    if (pay) flags.pay++;
    if (visa) flags.visa++;
  }
  return {
    jobs,
    week,
    latest,
    facets: {
      role: roleFacet(roles),
      roleGroup: Object.fromEntries(
        GROUP_NAMES.map((group, at) => [group, perGroup[at]!]),
      ) as Record<KindGroup, number>,
      workplace: { remote: works[1]!, hybrid: works[2]!, onsite: works[3]! },
      country: Array.from(perCountry, (n, at) => ({ code: COUNTRY_CODES[at]! as string, n }))
        .filter(({ n }) => n > 0)
        .sort((a, b) => b.n - a.n || (a.code < b.code ? -1 : 1))
        .slice(0, TOP_COUNTRIES),
      level: levelsOf(levels),
      type: typeFacet(types),
      size: Object.fromEntries(COMPANY_SIZES.map((value, at) => [value, perSize[at]!])) as Record<
        CompanySize,
        number
      >,
      ...flags,
    },
  };
}

// Best usual pay first, one currency at a time (the one most of these companies pay in first), never converted;
// companies with too few jobs posting pay come last, most jobs first.
function byUsualPay(ix: CompanyIndex, list: number[], jobs: ArrayLike<number>): number[] {
  const pays = new Map(list.map((g) => [g, companyPay(ix, g)]));
  const uses = new Map<string, number>();
  for (const pay of pays.values())
    if (pay) uses.set(pay.currency, (uses.get(pay.currency) ?? 0) + 1);
  return list.sort((a, b) => {
    const [x, y] = [pays.get(a), pays.get(b)];
    if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1) || jobs[b]! - jobs[a]! || a - b;
    if (x.currency !== y.currency)
      return uses.get(y.currency)! - uses.get(x.currency)! || (x.currency < y.currency ? -1 : 1);
    return y.median - x.median || jobs[b]! - jobs[a]! || a - b;
  });
}

export function companiesPage(
  ix: CompanyIndex,
  query: CompaniesQuery,
  now: number,
): CompaniesResponse {
  const { jobs, week, latest, facets } = matchCompanies(ix, query, nameTest(query.q), now);
  // Already in order by jobs; the other sorts reorder it.
  let list: number[] = [];
  const sorted = query.sort === "name" ? ix.byName : ix.byJobs;
  for (const g of sorted) if (jobs[g]! > 0) list.push(g);
  // By jobs and by newest, companies with a logo come first (owner, 2026-12-20).
  const logos = logoIndex();
  const logo = (g: number) => (Object.hasOwn(logos, ix.prep.slugs[g]!) ? 1 : 0);
  if (query.sort === "jobs") list.sort((a, b) => logo(b) - logo(a) || jobs[b]! - jobs[a]! || a - b);
  if (query.sort === "new")
    list.sort(
      (a, b) => logo(b) - logo(a) || week[b]! - week[a]! || latest[b]! - latest[a]! || a - b,
    );
  if (query.sort === "pay") list = byUsualPay(ix, list, jobs);
  const fails = failsOf(ix.prep, query, now);
  const start = (query.page - 1) * COMPANIES_PAGE_SIZE;
  return {
    total: list.length,
    page: query.page,
    pages: Math.min(COMPANIES_MAX_PAGE, Math.ceil(list.length / COMPANIES_PAGE_SIZE)),
    companies: list
      .slice(start, start + COMPANIES_PAGE_SIZE)
      .map((g) => summaryOf(ix, g, (row) => fails(row) === 0, now)),
    ...(query.page === 1 ? { facets } : {}),
  };
}

// Companies whose top skills and occupations overlap this one's most, rarer ones weighing more; more open jobs
// break a tie.
function similarTo(ix: CompanyIndex, g: number): CompanyDetail["similar"] {
  const sim = similarIndexFor(ix);
  const groups = ix.jobs.length;
  const score = new Map<number, number>();
  const add = (lists: Map<number, Int32Array>, sig: Int32Array, width: number, weight: number) => {
    for (let at = g * width; at < (g + 1) * width; at++) {
      const list = sig[at] === NONE ? undefined : lists.get(sig[at]!);
      if (!list || list.length < 2) continue;
      const idf = weight * Math.log(groups / list.length);
      for (const other of list) if (other !== g) score.set(other, (score.get(other) ?? 0) + idf);
    }
  };
  add(sim.bySkill, sim.sigSkills, SIG_SKILLS, 1);
  add(sim.byOcc, sim.sigOccs, SIG_OCCS, 2);
  return [...score]
    .filter(([other, value]) => value > 0 && ix.jobs[other]! > 0)
    .sort((a, b) => b[1] - a[1] || ix.jobs[b[0]]! - ix.jobs[a[0]]! || a[0] - b[0])
    .slice(0, SIMILAR)
    .map(([other]) => ({
      slug: ix.prep.slugs[other]!,
      name: ix.names[other]!,
      logo: logoOf(ix.prep.slugs[other]!),
      jobs: ix.jobs[other]!,
    }));
}

export function companyDetail(ix: CompanyIndex, slug: string, now: number): CompanyDetail | null {
  const g = ix.prep.slugAt.get(slug);
  if (g === undefined || ix.jobs[g] === 0) return null;
  const t = tally(ix, g, null, now);
  // Cities when most of its jobs name one, else countries: never the two mixed in one list.
  const cities = new Map([...t.places].filter(([key]) => key > 0));
  let inCities = 0;
  for (const n of cities.values()) inCities += n;
  const byCity = inCities * 2 >= t.jobs && cities.size > 0;
  return {
    slug,
    name: ix.names[g]!,
    logo: logoOf(slug),
    jobs: t.jobs,
    newThisWeek: t.week,
    countries: t.countries.size,
    places: topPlacesOf(byCity ? cities : t.byCountry, DETAIL_PLACES),
    levels: levelsOf(t.levels),
    workplaces: Object.fromEntries(
      WORKPLACES.map((value, w) => [value, t.workplaces[w + 1]!]),
    ) as Record<Workplace, number>,
    postedByDay: t.days,
    similar: similarTo(ix, g),
    placesAre: byCity ? "cities" : "countries",
    new30: t.days.reduce((sum, n) => sum + n, 0),
    remoteShare: t.jobs > 0 ? Math.round((t.workplaces[1]! / t.jobs) * 100) / 100 : 0,
    pay: companyPay(ix, g),
  };
}

function companyPay(ix: CompanyIndex, g: number): CompanyDetail["pay"] {
  const { prep } = ix;
  const { scan } = prep.data;
  const paid: number[] = [];
  for (let r = ix.rowsAt[g]!; r < ix.rowsAt[g + 1]!; r++) {
    const i = ix.rows[r]!;
    if (scan.payCode[i] !== 0 && prep.payOdd[i] !== 1) paid.push(i);
  }
  const main = currencyCounts(scan, paid)[0];
  if (!main || main[1] < COMPANY_PAY_MIN_N) return null;
  const sorted = sortedYearly(
    scan,
    paid.filter((row) => currencyPart(scan.payCode[row]!) === main[0]),
  );
  return {
    currency: currencyOfCode(main[0] << 3)!,
    n: sorted.length,
    median: median(sorted),
    p25: Math.round(quantile(sorted, 0.25)),
    p75: Math.round(quantile(sorted, 0.75)),
  };
}

// ---- The answers.

export async function boardCompanies(
  db: Db,
  query: CompaniesQuery,
  now = Date.now(),
): Promise<CompaniesResponse> {
  const prep = preparedFor(await boardData(db), now);
  return companiesPage(companyIndexFor(prep, now), query, now);
}

export async function boardCompany(
  db: Db,
  slug: string,
  now = Date.now(),
): Promise<CompanyDetail | null> {
  const [data, { about, founders }] = await Promise.all([boardData(db), companyDetails(slug)]);
  const company = companyDetail(companyIndexFor(preparedFor(data, now), now), slug, now);
  if (!company) return null;
  return {
    ...company,
    ...(about ? { about } : {}),
    ...(founders.length > 0 ? { founders: { locked: true, count: founders.length } } : {}),
  };
}

// The founders block for one viewer: the people for Pro (pro: seesFullJobs), else only how many.
export async function boardFounders(
  slug: string,
  pro: boolean,
): Promise<LockedFounders | OpenFounders> {
  const { founders } = await companyDetails(slug);
  if (!pro) return { locked: true, count: founders.length };
  return {
    locked: false,
    people: founders.map(({ name, role, profile }) => ({
      name,
      role,
      ...(profile ? { profile } : {}),
    })),
  };
}
