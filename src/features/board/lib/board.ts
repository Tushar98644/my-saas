import type { Db } from "@/db/client";
import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { cityById } from "@/features/jobs/lib/geo/cities";
import {
  boardOfId,
  fromMinutes,
  listingIdOf,
  publicJobId,
  toMinutes,
} from "@/features/jobs/lib/store/codes";
import { occupationOf, readTitle, wordsBesideOccupation } from "@/features/jobs/lib/job-titles";
import { companySlug, plainName } from "@/features/jobs/lib/companies/public-pages";
import {
  EMPLOYMENT_TYPES,
  SENIORITIES,
  type EmploymentType,
  type Seniority,
} from "@/features/jobs/lib/types";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { hasCompanyPage, loadCompanyPages } from "@/features/jobs/lib/files/company-pages";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { isFromCode, isOteCode } from "@/features/jobs/lib/facts/pay";
import { HOT_ONSITE } from "@/features/jobs/lib/store/packs";
import { companyKey } from "@/features/jobs/lib/facts/visa";
import { PARTS, partsFor } from "./board-file";
import { boardData, dataOfScan, type BoardCard, type BoardData, type RowFacts } from "./data";
import {
  BOARD_MAX_PAGE,
  BOARD_PAGE_SIZE,
  canonicalQuery,
  WORKPLACES,
  type BoardQuery,
  type Workplace,
} from "./query";
import { qRowsFor } from "./postings";
import { correctedQuery, FEW_JOBS } from "./suggest";
import { understand } from "./understand";
import { loadLogos, logoOf } from "@/features/companies/lib/facts/logos";
import { payOfRow, type BoardPay } from "./pay";
import { displayPlace, displayTitle, plainRole, titleKey } from "./display";
import { usualPayOf, type UsualPay } from "./usual-pay";
import { openingOf } from "@/features/jobs/lib/match/paywall";
import { historyFor } from "@/features/jobs/lib/store/history";
import {
  listBoard,
  pageOf,
  prepareBoard,
  preparedFor,
  relaxCounts,
  roleRankOf,
  searchBoard,
  whereTest,
  type BoardFacets,
  type BoardFilters,
  type BoardListing,
  type BoardResult,
  type PayByLevel,
  type RelaxFilter,
  type Prepared,
  type RoleRank,
  type RowTest,
  oldestShown,
} from "./search";

// Built field by field: never an apply link, board job id, the job's board or more of its post.

export type { BoardPay } from "./pay";

export type BoardJob = {
  id: string;
  title: string;
  company: string;
  companySlug: string | null;
  companyPage?: true;
  logo: string | null;
  place: string;
  country: string | null;
  workplace: Workplace | null;
  level: Seniority | null;
  type: EmploymentType | null;
  pay: BoardPay | null;
  postedAt: string;
  skills: string[];
  isNew: boolean;
  visa: boolean;
  places?: number;
  history?: BoardHistory;
  usual?: UsualPay;
  // Empty and not cut: it has no description. Absent: ask for them.
  first?: [text: string, cut: boolean];
};

export type BoardHistory = { posts: number; since: string };

export const HISTORY_SAYS_MS = 30 * DAY_MS;

export function boardHistory(
  posts: number,
  firstAt: number,
  now: number,
): BoardHistory | undefined {
  if (!(firstAt > 0)) return undefined;
  if (posts >= 2) return { posts, since: new Date(firstAt).toISOString() };
  if (now - firstAt >= HISTORY_SAYS_MS) return { posts: 1, since: new Date(firstAt).toISOString() };
  return undefined;
}

export type BoardResponse = {
  total: number;
  page: number;
  pages: number;
  updatedAt: string;
  newToday: number;
  countries: number;
  companies: number;
  facets: BoardFacets;
  topCompanies: BoardCompany[];
  payByLevel: PayByLevel;
  jobs: BoardJob[];
  related?: { role: string; jobs: BoardJob[] };
  didYouMean?: string;
  understood?: { what: string; where: string };
  relax?: { filter: RelaxFilter; count: number }[];
};

export type BoardCompany = {
  name: string;
  slug: string | null;
  page?: true;
  logo: string | null;
  count: number;
};

const SKILLS = 5;

export function rowFacts(prep: Prepared, row: number, location = ""): RowFacts {
  const { scan, skillNames } = prep.data;
  const skills: string[] = [];
  for (let k = scan.skillAt[row]!; k < scan.skillAt[row + 1]! && skills.length < SKILLS; k++) {
    const skill = skillNames.get(scan.skills[k]!);
    if (skill) skills.push(skill);
  }
  return {
    id: scan.id[row]!,
    company: prep.nameOf(row),
    place: placeOf(prep, row, location),
    skills,
    usual: usualPayOf(prep, row),
    onsite: (scan.facts[row]! & HOT_ONSITE) !== 0,
  };
}

function placeOf(prep: Prepared, row: number, location: string): string {
  const { scan } = prep.data;
  if (location)
    return displayPlace(location, { city: prep.cityCountry[row]! >= 0 ? scan.city[row]! : 0 });
  const city = cityById(scan.city[row]!);
  if (city) return `${city.name}, ${countryName(city.country)}`;
  if (prep.country[row]! >= 0) return countryName(COUNTRY_CODES[prep.country[row]!]!);
  return prep.placeTokens[scan.places[row]!]!.includes("*") ? "Anywhere" : "";
}

export function boardJobOf(
  prep: Prepared,
  row: number,
  card: BoardCard | undefined,
  now: number,
): BoardJob {
  const { scan } = prep.data;
  const facts = card?.facts ?? rowFacts(prep, row, card?.location);
  const name = plainName(facts.company);
  const slug = companySlug(name) || null;
  const posted = scan.posted[row]!;
  const said = WORKPLACES[prep.workplace[row]! - 1] ?? null;
  const own = fromMinutes(posted);
  const first = card?.first ? Math.min(fromMinutes(card.first), own) : own;
  const history = boardHistory(card?.posts ?? 1, first, now);
  const { usual } = facts;
  const opening = openingOf(card?.opening);
  return {
    id: publicJobId(facts.id),
    title: card ? displayTitle(card.title) : "",
    company: name,
    companySlug: slug,
    companyPage: hasCompanyPage(slug) || undefined,
    logo: logoOf(slug),
    place: facts.place,
    country: prep.country[row]! >= 0 ? COUNTRY_CODES[prep.country[row]!]! : null,
    workplace: said === "onsite" && !facts.onsite ? null : said,
    level: SENIORITIES[prep.level[row]!] ?? null,
    type: EMPLOYMENT_TYPES[prep.type[row]! - 1] ?? null,
    pay: payOfRow(scan, row),
    postedAt: new Date(fromMinutes(posted)).toISOString(),
    skills: facts.skills,
    isNew: posted >= toMinutes(now - DAY_MS),
    visa: prep.visa[row] === 1,
    ...(history ? { history } : {}),
    ...(usual ? { usual } : {}),
    ...(opening ? { first: opening } : {}),
  };
}

export async function boardPage(
  db: Db,
  asked: BoardQuery,
  now = Date.now(),
): Promise<BoardResponse> {
  return boardPageOf(db, preparedFor(await boardData(db, partsFor(asked)), now), asked, now);
}

const LISTED = 40;
const listed = new WeakMap<Prepared, Map<string, { at: number; listing: BoardListing }>>();

async function listingOf(
  prep: Prepared,
  query: BoardQuery,
  now: number,
  filtersOf: () => Promise<BoardFilters>,
): Promise<BoardListing> {
  const kept = listed.get(prep) ?? new Map<string, { at: number; listing: BoardListing }>();
  listed.set(prep, kept);
  const key = canonicalQuery({ ...query, page: 1, job: "" });
  const known = kept.get(key);
  kept.delete(key);
  const fresh = known && now >= known.at && now - known.at < HOUR_MS;
  const entry = fresh ? known : { at: now, listing: listBoard(prep, await filtersOf()) };
  kept.set(key, entry);
  if (kept.size > LISTED) kept.delete(kept.keys().next().value!);
  return entry.listing;
}

export async function boardPageOf(
  db: Db,
  prep: Prepared,
  asked: BoardQuery,
  now: number,
): Promise<BoardResponse> {
  const { data } = prep;
  const understood = understand(prep, asked);
  const query = understood ? { ...asked, q: understood.what, where: understood.where } : asked;
  const rank = roleRankOf(query.q);
  const filtersOf = async (): Promise<BoardFilters> => {
    await data.load(partsFor(query));
    const qRows = await qRowsFor(data, query.q);
    return { query, qRows, where: whereTest(prep, query.where), now, rank };
  };
  const listing = await listingOf(prep, query, now, filtersOf);
  const result = pageOf(listing, query.page);
  const few = query.page === 1 && result.total < RELATED_UNDER ? await filtersOf() : null;
  const fixed =
    few && query.q && result.total < FEW_JOBS
      ? await correctedQuery(prep, few, result.total)
      : null;
  const relax = result.total === 0 ? relaxCounts(prep, few ?? (await filtersOf())) : [];
  const { shown, cards } = await shownRows(db, prep, result, now);
  const related =
    few && rank ? await relatedJobs(prep, query, rank, few.where, result.rows, now) : undefined;
  return {
    total: result.total,
    page: query.page,
    pages: Math.min(BOARD_MAX_PAGE, Math.ceil(result.total / BOARD_PAGE_SIZE)),
    updatedAt: new Date(data.updatedAt).toISOString(),
    newToday: result.newToday,
    countries: prep.countries,
    companies: prep.companies,
    facets: result.facets,
    topCompanies: result.topCompanies.map(({ company, count }) => {
      const name = plainName(prep.companyList[company]!.name);
      const slug = companySlug(name) || null;
      return { name, slug, page: hasCompanyPage(slug) || undefined, logo: logoOf(slug), count };
    }),
    payByLevel: result.payByLevel,
    jobs: shownJobs(prep, shown, cards, now),
    ...(related && related.jobs.length > 0 ? { related } : {}),
    ...(fixed ? { didYouMean: understood ? `${fixed} ${understood.typed}` : fixed } : {}),
    ...(understood ? { understood: { what: understood.what, where: understood.where } } : {}),
    ...(relax.length > 0 ? { relax } : {}),
  };
}

async function shownRows(
  db: Db,
  prep: Prepared,
  result: Pick<BoardResult, "rows" | "before" | "after" | "folded">,
  now: number,
): Promise<{ shown: Shown[]; cards: Map<number, BoardCard> }> {
  const folded = prep.hasRep ? foldedRows(prep, result) : null;
  const rows = folded
    ? folded.flatMap(({ row, payFrom }) => (payFrom === undefined ? [row] : [row, payFrom]))
    : [...result.before, ...result.rows, ...result.after];
  const cards = rows.length > 0 ? await prep.data.cards(rows) : new Map<number, BoardCard>();
  await withDbHistory(db, prep, cards, now);
  return { shown: folded ?? groupRepeats(prep, result, cards), cards };
}

// A job whose card is missing (a run being replaced) is left out rather than shown without a title.
function shownJobs(
  prep: Prepared,
  shown: readonly Shown[],
  cards: ReadonlyMap<number, BoardCard>,
  now: number,
): BoardJob[] {
  const { scan } = prep.data;
  return shown.flatMap(({ row, places, payFrom }) => {
    const card = cards.get(row);
    if (!card) return [];
    const job = boardJobOf(prep, row, card, now);
    if (places > 0) job.places = places;
    if (payFrom !== undefined) {
      job.pay = payOfRow(scan, payFrom);
      const facts = cards.get(payFrom)?.facts;
      const usual = facts ? facts.usual : usualPayOf(prep, payFrom);
      if (usual) job.usual = usual;
    }
    return [job];
  });
}

export async function jobsOfRows(
  db: Db,
  prep: Prepared,
  rows: number[],
  folded: BoardResult["folded"],
  now: number,
): Promise<BoardJob[]> {
  const { shown, cards } = await shownRows(db, prep, { rows, before: [], after: [], folded }, now);
  return shownJobs(prep, shown, cards, now);
}

async function withDbHistory(
  db: Db,
  prep: Prepared,
  cards: Map<number, BoardCard>,
  now: number,
): Promise<void> {
  const rows = [...cards].filter(([, card]) => card.posts === undefined).map(([row]) => row);
  if (rows.length === 0) return;
  const idOf = (row: number) => publicJobId(prep.data.scan.id[row]!);
  const notes = await historyFor(db, rows.map(idOf), now);
  for (const row of rows) {
    const note = notes.get(idOf(row));
    if (note)
      cards.set(row, { ...cards.get(row)!, posts: note.posts, first: toMinutes(note.firstAt) });
  }
}

export function foldedRows(prep: Prepared, result: Pick<BoardResult, "rows" | "folded">): Shown[] {
  const { scan } = prep.data;
  return result.rows.map((row) => {
    const others = result.folded.get(row);
    if (!others) return { row, places: 0 };
    const places = new Set([row, ...others].map(prep.spotOf));
    const paid = scan.payCode[row] !== 0 ? row : (others.find((o) => scan.payCode[o] !== 0) ?? row);
    return { row, places: places.size - 1, ...(paid !== row ? { payFrom: paid } : {}) };
  });
}

type Shown = { row: number; places: number; payFrom?: number };

const samePay = (prep: Prepared, a: number, b: number) => {
  const { scan } = prep.data;
  if (scan.payCode[a] === 0 || scan.payCode[b] === 0) return true;
  return (
    scan.payCode[a] === scan.payCode[b] &&
    scan.payMin[a] === scan.payMin[b] &&
    scan.payMax[a] === scan.payMax[b]
  );
};

export function groupRepeats(
  prep: Prepared,
  result: Pick<BoardResult, "rows" | "before" | "after">,
  cards: ReadonlyMap<number, BoardCard>,
): Shown[] {
  const { scan } = prep.data;
  const keyOf = (row: number) => {
    const card = cards.get(row);
    if (!card) return null;
    return `${prep.companyOf[row]! >= 0 ? prep.companyOf[row] : prep.nameOf(row)}|${titleKey(card.title, card.location)}`;
  };
  const earlier = new Map<string, number[]>();
  for (const row of result.before) {
    const key = keyOf(row);
    if (key) (earlier.get(key) ?? earlier.set(key, []).get(key)!).push(row);
  }
  const groups: { key: string | null; rows: number[] }[] = [];
  const open = new Map<string, { key: string | null; rows: number[] }[]>();
  const join = (row: number, allowNew: boolean) => {
    const key = keyOf(row);
    if (key && earlier.get(key)?.some((other) => samePay(prep, other, row))) return;
    const found = key
      ? open.get(key)?.find((group) => samePay(prep, group.rows[0]!, row))
      : undefined;
    if (found) found.rows.push(row);
    else if (allowNew) {
      const group = { key, rows: [row] };
      groups.push(group);
      if (key) (open.get(key) ?? open.set(key, []).get(key)!).push(group);
    }
  };
  for (const row of result.rows) join(row, true);
  for (const row of result.after) join(row, false);
  return groups.map(({ rows }) => {
    const best =
      scan.payCode[rows[0]!] !== 0
        ? rows[0]!
        : (rows.find((row) => scan.payCode[row] !== 0) ?? rows[0]!);
    const places = new Set(
      rows.map((row) => {
        const card = cards.get(row);
        return scan.city[row]! > 0 ? `c${scan.city[row]}` : (card?.location ?? "").toLowerCase();
      }),
    );
    return { row: best, places: places.size - 1 };
  });
}

export const RELATED_UNDER = 10;
const RELATED_JOBS = 10;

async function relatedJobs(
  prep: Prepared,
  query: BoardQuery,
  rank: RoleRank,
  where: RowTest | null,
  found: readonly number[],
  now: number,
): Promise<{ role: string; jobs: BoardJob[] } | undefined> {
  if (rank.occupation <= 0) return undefined;
  const beside = wordsBesideOccupation(query.q);
  if (!beside) return undefined;
  const uses = await Promise.all(beside.map((word) => prep.data.postings(word)));
  if (uses.some((docs) => docs.length === 0)) return undefined;
  // The O*NET minor group ("29-1" of "29-1141"): packed / 1e5 of the full code, / 1e3 of rank's.
  const minor = Math.floor(rank.occupation / 1_000);
  const { scan } = prep.data;
  const taken = new Set(found);
  const near: RowTest = (row) =>
    !taken.has(row) &&
    scan.occ[row]! > 0 &&
    Math.floor(scan.occ[row]! / 100_000) === minor &&
    (!where || where(row));
  const result = searchBoard(prep, {
    query: { ...query, q: "", page: 1, sort: "new" },
    qRows: null,
    where: near,
    now,
    rank: { ...rank, only: false },
  });
  const rows = result.rows.slice(0, RELATED_JOBS);
  if (rows.length === 0) return undefined;
  const cards = await prep.data.cards(rows);
  const role = occupationOf(readTitle(query.q).occupation)?.name ?? "";
  return {
    role: plainRole(role),
    jobs: rows.flatMap((row) => {
      const card = cards.get(row);
      return card ? [boardJobOf(prep, row, card, now)] : [];
    }),
  };
}

export async function boardJobById(
  db: Db,
  publicId: string,
  now = Date.now(),
): Promise<BoardJob | null> {
  const id = listingIdOf(publicId.trim());
  if (id === null) return null;
  const data = await boardData(db, [...PARTS.list, "id", "byId"]);
  return listedJob(preparedFor(data, now), id, now);
}

async function listedJob(prep: Prepared, id: number, now: number): Promise<BoardJob | null> {
  const { data } = prep;
  const row = data.rowOf(id);
  if (row < 0 || prep.shown[row] !== 1) return null;
  if (data.scan.posted[row]! < oldestShown(data)) return null;
  const card = (await data.cards([row])).get(row);
  return card ? boardJobOf(prep, row, card, now) : null;
}

// From the job's own card, as the whole list takes a cold server a second or more to load.
export async function boardJobAlone(
  db: Db,
  publicId: string,
  now = Date.now(),
): Promise<BoardJob | null> {
  const id = listingIdOf(publicId.trim());
  if (id === null) return null;
  if (jobFilesOn()) {
    const data = await dataOfOne(id);
    if (!data) return null;
    const prep = prepareBoard(data, now);
    const job = await listedJob(prep, id, now);
    if (!job || !needsTheList(prep)) return job;
  }
  return boardJobById(db, publicId, now);
}

async function dataOfOne(id: number): Promise<BoardData | null> {
  const { fileJobsByIds, jobRun } = await import("@/features/jobs/lib/files/read");
  const { scanOf } = await import("@/features/jobs/lib/files/scan-of");
  const [run, [job]] = await Promise.all([
    jobRun(),
    fileJobsByIds([id], { withLinks: false }),
    loadLogos(),
    loadCompanyPages(),
  ]);
  if (!job) return null;
  const board = run.boards.get(boardOfId(id));
  const company = companyKey(job.company || (board?.company ?? ""));
  const { title, location, history } = job;
  return dataOfScan({
    version: `job:${run.version}:${id}`,
    updatedAt: run.meta.at,
    scan: scanOf([job]),
    rowOf: (of) => (of === id ? 0 : -1),
    boardSource: () => board?.source,
    boardCompany: () => board?.company ?? "",
    boardStartup: () => board?.startup === true,
    skillNames: run.skillNames,
    visa: new Map(
      run.meta.visa
        .filter(([key]) => key === company)
        .map(([key, ukSponsor, h1bYear]) => [key, { ukSponsor, h1bYear }]),
    ),
    cards: async () => new Map([[0, { title, location, ...history }]]),
  });
}

function needsTheList({ data: { scan }, country, region, workplace }: Prepared): boolean {
  const pay = scan.payCode[0]!;
  const compared = pay !== 0 && !isOteCode(pay) && !isFromCode(pay) && scan.occ[0]! > 0;
  return compared || (country[0]! < 0 && region[0] === 0 && workplace[0] !== 1);
}
