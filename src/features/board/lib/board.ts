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

// The public job board (GET /api/board, /api/board/[id]): anyone may search every open job. Only what a public
// page may show leaves here: never an apply link, a board job id, the job's board or more of its post than the first
// lines (src/features/jobs/lib/match/paywall.ts). Each job is built field by field, so nothing else can slip in.

export type { BoardPay } from "./pay";

export type BoardJob = {
  id: string;
  title: string;
  company: string;
  companySlug: string | null;
  // The address of its company's logo; null when its website gives none.
  logo: string | null;
  place: string;
  country: string | null;
  workplace: Workplace | null;
  level: Seniority | null;
  type: EmploymentType | null;
  // The pay range as posted (its currency and period), null when the post states none.
  pay: BoardPay | null;
  postedAt: string;
  skills: string[];
  isNew: boolean;
  visa: boolean;
  // The same job (company, title and pay) posted in this many other places, shown as this one row.
  places?: number;
  // Its past (history.ts), only when there is something to say: posted 2+ times (7+ days apart) since `since`, or
  // open since `since` for HISTORY_SAYS_MS or longer.
  history?: BoardHistory;
  // Its pay against the usual pay for its occupation, level and currency (usual-pay.ts), when 10+ jobs make a median.
  usual?: UsualPay;
  // Its description's first lines and whether there is more (paywall.ts openingOf): never the rest of it.
  first?: [text: string, cut: boolean];
};

export type BoardHistory = { posts: number; since: string };

// A job open this long says "Open since"; the dashboard's cards wait 60 days (history.ts LONG_OPEN_MS).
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
  // The 5 companies with the most jobs matching the filters, most first.
  topCompanies: BoardCompany[];
  // Median yearly pay (midpoint) per level among matching jobs that post pay in the result's main currency (the one
  // most of them use), levels with 5 or more only.
  payByLevel: PayByLevel;
  jobs: BoardJob[];
  // A role query with few jobs (under RELATED_UNDER): jobs in roles close to it (the same O*NET minor group), when
  // the query clearly names an occupation. `role` is the occupation the query reads as.
  related?: { role: string; jobs: BoardJob[] };
  // Few or no jobs and a misspelled word: the query with it corrected, which has jobs (suggest.ts).
  didYouMean?: string;
  // The role and place `q` was read as, when it held both and no `where` was given (understand.ts).
  understood?: { what: string; where: string };
  // No jobs: the single filters whose removal gives some, most first, at most 3.
  relax?: { filter: RelaxFilter; count: number }[];
};

export type BoardCompany = {
  name: string;
  slug: string | null;
  logo: string | null;
  count: number;
};

const SKILLS = 5;

// What a row says beside its title, from the scan; a board file keeps it with the titles (board-file.ts).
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
  const posted = scan.posted[row]!;
  const said = WORKPLACES[prep.workplace[row]! - 1] ?? null;
  // The job's own first sighting stands in for a history key the cap dropped (history.ts historyFor).
  const own = fromMinutes(posted);
  const first = card?.first ? Math.min(fromMinutes(card.first), own) : own;
  const history = boardHistory(card?.posts ?? 1, first, now);
  const { usual } = facts;
  const opening = openingOf(card?.opening);
  return {
    id: publicJobId(facts.id),
    title: card ? displayTitle(card.title) : "",
    company: name,
    companySlug: companySlug(name) || null,
    logo: logoOf(companySlug(name)),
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

// ---- The board's answers.

export async function boardPage(
  db: Db,
  asked: BoardQuery,
  now = Date.now(),
): Promise<BoardResponse> {
  return boardPageOf(db, preparedFor(await boardData(db, partsFor(asked)), now), asked, now);
}

// The searches asked last, whole: the next page of one is a slice of it. An hour, as "last 24 hours" moves on.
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
      return { name, slug, logo: logoOf(slug), count };
    }),
    payByLevel: result.payByLevel,
    jobs: shownJobs(prep, shown, cards, now),
    ...(related && related.jobs.length > 0 ? { related } : {}),
    ...(fixed ? { didYouMean: understood ? `${fixed} ${understood.typed}` : fixed } : {}),
    ...(understood ? { understood: { what: understood.what, where: understood.where } } : {}),
    ...(relax.length > 0 ? { relax } : {}),
  };
}

// A page's rows with their repeats folded, and the cards of those it shows.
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

// These rows of a result as board jobs, in their order, repeats folded as on a page of the search (fit.ts).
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

// The database load's cards carry no history: reposts from job_history (history.ts historyFor).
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

// With repeats numbered in the scan, searchBoard already folded them across all results: each listed row with the
// count of other places among its folded postings (by city, else by place text).
export function foldedRows(prep: Prepared, result: Pick<BoardResult, "rows" | "folded">): Shown[] {
  const { scan } = prep.data;
  return result.rows.map((row) => {
    const others = result.folded.get(row);
    if (!others) return { row, places: 0 };
    const places = new Set([row, ...others].map(prep.spotOf));
    // A leader without pay shows a folded posting's (the same job, so the same range).
    const paid = scan.payCode[row] !== 0 ? row : (others.find((o) => scan.payCode[o] !== 0) ?? row);
    return { row, places: places.size - 1, ...(paid !== row ? { payFrom: paid } : {}) };
  });
}

// ---- One row for a job posted again: the same company, title (titleKey) and pay, shown once.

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

// The page's rows with repeats folded into the first (newest) one, which takes a repeat's pay when it has none; a row
// repeating one just before the page was shown there. `places` counts the other places (its repeats on the page and
// just after it, by their place text). Totals and facets count every posting.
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

// ---- Few jobs for a role: jobs in roles close to it.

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
  // Only a clear role has nearby ones: every other word must be one that jobs use.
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

// One job as the board shows it, by its public id; null for anything the board wouldn't list.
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

// The same for a page that opens this one job: from the job's own card, as the whole list takes a cold server a second
// or more to load. Only a job the card can't say everything of is looked up in the list.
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

// The board's data with this job alone in it, so it is read by the very code that reads the list; null when it's gone.
async function dataOfOne(id: number): Promise<BoardData | null> {
  const { fileJobsByIds, jobRun } = await import("@/features/jobs/lib/files/read");
  const { scanOf } = await import("@/features/jobs/lib/files/export");
  const [run, [job]] = await Promise.all([
    jobRun(),
    fileJobsByIds([id], { withLinks: false }),
    loadLogos(),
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

// What only the other jobs tell of the one in `prep`: how its pay compares (usual-pay.ts), and the country of a place
// that names none (search.ts prepareBoard, from its employer's other jobs).
function needsTheList({ data: { scan }, country, region, workplace }: Prepared): boolean {
  const pay = scan.payCode[0]!;
  const compared = pay !== 0 && !isOteCode(pay) && !isFromCode(pay) && scan.occ[0]! > 0;
  return compared || (country[0]! < 0 && region[0] === 0 && workplace[0] !== 1);
}
