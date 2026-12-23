import { hasProTools, type PlanId } from "@/config/plans";
import type { Db } from "@/db/client";
import { together, type RowsOf } from "@/db/together";
import type { Locale } from "@/i18n/config";
import type { MeResponse } from "@/lib/api/types";
import { loadMessages } from "@/i18n/messages";
import { knownTimeZone } from "@/lib/day-start";
import { settingsPart } from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { workProfileOf } from "@/features/eligibility/lib/records";
import {
  familyOf,
  listingIdOf,
  matchLevel,
  publicJobId,
  unpackOccupation,
} from "@/features/jobs/lib/store/codes";
import { freeMatchesLeft } from "@/features/jobs/lib/match/free-matches";
import { jobLangsFor } from "@/features/jobs/lib/match/job-langs";
import { lookingForOf, titleFits } from "@/features/jobs/lib/match/looking-for";
import {
  KIND,
  kindOf,
  matchJob,
  personFrom,
  unmatched,
  type MatchableJob,
  type MatchPerson,
} from "@/features/jobs/lib/match/match";
import { OCCUPATIONS, occupationOf, readJob } from "@/features/jobs/lib/job-titles";
import {
  levelFactor,
  levelGap,
  ORDER_LIMITS,
  SCORE_LIMITS,
  SCORE_WEIGHTS,
  skillPart,
  zoneFactor,
} from "@/features/jobs/lib/match/order";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import { matchProfileOf } from "@/features/jobs/lib/match/profile";
import { rankJobs, withOccupation } from "@/features/jobs/lib/match/rank";
import { DEFAULT_SKILL_WEIGHT, readSkills } from "@/features/jobs/lib/read/records";
import {
  DEFAULT_FILTERS,
  SENIORITIES,
  type LookingFor,
  type MatchLabel,
} from "@/features/jobs/lib/types";
import { rankingReads } from "@/features/jobs/lib/match/known";
import { defaultResumeOf, defaultResumePart } from "@/features/notifications/lib/weekly-jobs";
import { DAY_MS } from "@/lib/time";
import { boardJobById, jobsOfRows, type BoardJob } from "./board";
import { qRowsFor } from "./postings";
import type { BoardPart } from "./board-file";
import { boardData } from "./data";
import { displayTitle } from "./display";
import { BOARD_PAGE_SIZE, canonicalQuery, type BoardQuery } from "./query";
import { understand } from "./understand";
import { preparedFor, roleRankOf, searchBoard, whereTest, type Prepared } from "./search";

// Fit on the public board, for a signed-in person with a resume: the Jobs tab's own reading of a job against the
// resume (match.ts matchJob for the label and the skills, order.ts's role, skills and level parts with their weights
// for the number). Recency and place are left out: they rank a list, they don't say how well a job fits.

export const FIT_MAX_IDS = 20;
const MISSING_SHOWN = 2;

export type BoardFit = {
  id: string;
  // 0..100.
  score: number;
  label: MatchLabel | null;
  // "Matches 5 of 7 skills; missing SQL, Tableau"
  reason: string;
  found: string[];
  missing: string[];
  // The match's own notes ("A step up: senior", "Asks for 5+ years").
  notes: string[];
};

export type BoardFitResponse = {
  hasResume: boolean;
  // Free: fits holds only today's best matches; every other job's score stays on the server.
  locked: boolean;
  fits: BoardFit[];
  // The ids of the jobs they saved.
  saved?: string[];
};
// ?me=1: GET /api/me's answer beside it; fit null when only that half could be read.
export type BoardFitAndMe = { fit: BoardFitResponse | null; me: Omit<MeResponse, "ok"> };

// "Best fit" over every open job. On Free: today's matches and how many more there are.
export type BoardBestResponse = BoardFitResponse & {
  jobs: BoardJob[];
  page: number;
  pages: number;
  // Matching jobs beyond the ones sent; 0 on Pro, whose pages hold them all.
  more: number;
  // A Pro search by fit: the jobs in the search, and how many of them (the closest) are listed in order.
  search?: { total: number; ranked: number };
};

const FIT_WEIGHT = SCORE_WEIGHTS.role + SCORE_WEIGHTS.skills + SCORE_WEIGHTS.level;

export function fitReason(found: readonly string[], keywords: readonly string[], fallback: string) {
  if (keywords.length === 0) return fallback;
  const missing = keywords.filter((skill) => !found.includes(skill));
  const head = `Matches ${found.length} of ${keywords.length} ${keywords.length === 1 ? "skill" : "skills"}`;
  if (missing.length === 0) return head;
  const more = missing.length > MISSING_SHOWN ? ` and ${missing.length - MISSING_SHOWN} more` : "";
  return `${head}; missing ${missing.slice(0, MISSING_SHOWN).join(", ")}${more}`;
}

// One job, as the Jobs tab reads it: its title, every skill it names, its level and least years.
export function jobFit(
  person: MatchPerson,
  lookingFor: Pick<LookingFor, "title">,
  job: { id: string; title: string; keywords: string[]; level: number; minYears: number },
  weight: (skill: string) => number,
): BoardFit {
  const read = readJob(job.title, job.keywords);
  const occupation = occupationOf(read.occupation);
  const facts: MatchableJob = {
    title: job.title,
    keywords: job.keywords,
    seniority: SENIORITIES[job.level] ?? null,
    minYears: job.minYears > 0 ? job.minYears : null,
    family: read.family,
    occupation: occupation?.code ?? null,
    occupationName: occupation?.name ?? null,
    zone: occupation?.zone ?? null,
  };
  const match = matchJob(person, facts) ?? unmatched(facts);
  const kind = kindOf(person, facts).weight;
  const role = Math.min(
    1,
    kind * (lookingFor.title && titleFits(job.title, lookingFor.title) ? ORDER_LIMITS.titleFit : 1),
  );
  const skills = skillPart(match, job.keywords, weight);
  const level =
    levelFactor(levelGap(person.seniority, facts.seniority)) * zoneFactor(person, facts);
  const raw =
    (SCORE_WEIGHTS.role * role + SCORE_WEIGHTS.skills * skills + SCORE_WEIGHTS.level * level) /
    FIT_WEIGHT;
  return {
    id: job.id,
    score: Math.max(0, Math.min(100, Math.round(raw * 100))),
    label: match.label,
    reason: fitReason(match.found, job.keywords, match.reason),
    found: match.found,
    missing: match.missing,
    notes: match.notes,
  };
}

function jobOfRow(prep: Prepared, row: number, id: string, title: string) {
  const { scan, skillNames } = prep.data;
  const keywords: string[] = [];
  for (let k = scan.skillAt[row]!; k < scan.skillAt[row + 1]!; k++) {
    const name = skillNames.get(scan.skills[k]!);
    if (name && !keywords.includes(name)) keywords.push(name);
  }
  return {
    id,
    title,
    keywords,
    level: prep.level[row]!,
    minYears: (scan.facts[row]! >> FACTS_SHIFT.minYears) & 31,
  };
}

// A search by fit: every job in it is scored from the scan alone, then the closest are read and scored in full.
export const FIT_RANKED = 400;

// jobFit's number (0..1) from the scan's own codes, for every row of a search: no title or card is read, so only the
// small lift for a title that says the role asked for is missing.
function quickFit(prep: Prepared, person: MatchPerson, weight: (skill: string) => number) {
  const { scan, skillNames } = prep.data;
  const skills = new Map<number, { weight: number; has: boolean }>();
  const skillOf = (id: number) => {
    let known = skills.get(id);
    if (!known) {
      const name = skillNames.get(id);
      known = { weight: name ? weight(name) : 0, has: !!name && person.skills.has(name) };
      skills.set(id, known);
    }
    return known;
  };
  const roles = new Map<number, { kind: number; zone: number }>();
  const roleOf = (occ: number, family: number) => {
    const key = occ * 32 + family;
    let known = roles.get(key);
    if (!known) {
      const occupation = occupationOf(unpackOccupation(occ));
      const facts = { title: "", family: familyOf(family), occupation: occupation?.code ?? null };
      known = {
        kind: kindOf(person, facts).weight,
        zone: zoneFactor(person, { ...facts, zone: occupation?.zone ?? null }),
      };
      roles.set(key, known);
    }
    return known;
  };
  const levels = SENIORITIES.map((level) => levelFactor(levelGap(person.seniority, level)));
  return (row: number): number => {
    const role = roleOf(scan.occ[row]!, (scan.facts[row]! >> FACTS_SHIFT.family) & 31);
    let asked = 0;
    let found = 0;
    let count = 0;
    for (let k = scan.skillAt[row]!; k < scan.skillAt[row + 1]!; k++) {
      const skill = skillOf(scan.skills[k]!);
      asked += skill.weight;
      if (!skill.has) continue;
      found += skill.weight;
      count++;
    }
    // Another kind of work needs two shared skills to count as a match at all (match.ts matchJob).
    if (role.kind < KIND.same && count < 2) found = 0;
    const coverage = asked === 0 ? 0 : found / asked;
    const skillScore = 0.5 * coverage + 0.5 * Math.min(1, found / SCORE_LIMITS.skillsFull);
    return (
      SCORE_WEIGHTS.role * Math.min(1, role.kind) +
      SCORE_WEIGHTS.skills * skillScore +
      SCORE_WEIGHTS.level * (levels[matchLevel(prep.level[row]!)] ?? 1) * role.zone
    );
  };
}

// The k rows with the highest score, best first; the earlier (newer) row first on a tie.
export function closestRows(rows: readonly number[], score: (row: number) => number, k: number) {
  const scores = Float64Array.from(rows, score);
  return Array.from(rows, (_, i) => i)
    .sort((a, b) => scores[b]! - scores[a]! || a - b)
    .slice(0, k)
    .map((i) => rows[i]!);
}

// Whether the query narrows the board at all; its page, order and open job don't.
export const narrows = (query: BoardQuery): boolean =>
  canonicalQuery({ ...query, page: 1, sort: "new", companies: false, job: "" }) !== "";

type Reader = { id: string; plan: PlanId };
// defer: writes that can wait until the answer is sent.
type Ask = {
  timeZone?: string | null;
  locale?: Locale;
  now?: number;
  defer?: (write: () => Promise<void>) => void;
  // What the statement that signed the person in read of them (fitReads); left out, it's read here.
  rows?: FitRows;
};

export const fitReads = (id: AccountId) => ({
  resume: defaultResumePart(id),
  settings: settingsPart(id),
  ...rankingReads(id),
});
type FitRows = RowsOf<ReturnType<typeof fitReads>>;

async function personOf(db: Db, userId: string, ask: Ask, now: number) {
  const rows = ask.rows ?? (await together(db, fitReads(userId)));
  const resume = defaultResumeOf(rows.resume);
  const work = workProfileOf(rows.settings[0] ?? null);
  if (!resume) return null;
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  const lookingFor = lookingForOf(profile, work.profile, work.lookingFor);
  return { rows, profile, work, lookingFor };
}
type Known = NonNullable<Awaited<ReturnType<typeof personOf>>>;

async function readerOf(db: Db, known: Known, now: number, parts?: readonly BoardPart[]) {
  const [data, skills] = await Promise.all([
    boardData(db, parts),
    readSkills(db).catch(() => null),
  ]);
  const lookingFor = withOccupation(known.lookingFor, known.profile.skills);
  const person = personFrom(known.profile, lookingFor, OCCUPATIONS);
  const weight = (skill: string) => skills?.weights.get(skill) ?? DEFAULT_SKILL_WEIGHT;
  return { data, lookingFor, person, weight, prep: preparedFor(data, now) };
}

// What a job's fit is read from, beside its title (jobOfRow): under half of the board's columns.
const FIT_PARTS: BoardPart[] = ["id", "byId", "blocks", "level", "facts", "skillAt", "skills"];

async function fitsOf(db: Db, known: Known, publicIds: readonly string[], now: number) {
  if (publicIds.length === 0) return [];
  const { data, lookingFor, person, weight, prep } = await readerOf(db, known, now, FIT_PARTS);
  const wanted = publicIds.flatMap((publicId) => {
    const id = listingIdOf(publicId);
    if (id === null) return [];
    const row = data.rowOf(id);
    return row >= 0 && prep.shown[row] === 1 ? [{ id, row }] : [];
  });
  const cards = wanted.length > 0 ? await data.cards(wanted.map(({ row }) => row)) : new Map();
  return wanted.flatMap(({ id, row }) => {
    const card = cards.get(row);
    if (!card) return [];
    const job = jobOfRow(prep, row, publicJobId(id), displayTitle(card.title));
    return [jobFit(person, lookingFor, job, weight)];
  });
}

// The Jobs tab's own ranking, asked the way its route asks (api/jobs/matches), so both show the same jobs.
async function matchesOf(db: Db, user: Reader, known: Known, page: number, ask: Ask, now: number) {
  const free = !hasProTools(user.plan);
  const locale = ask.locale ?? "en";
  const ranked = await rankJobs(db, {
    userId: user.id,
    view: "matches",
    profile: known.profile,
    filters: { ...DEFAULT_FILTERS, remote: known.lookingFor.remote },
    page: free ? 1 : page,
    workProfile: free ? null : known.work.profile,
    lookingFor: known.lookingFor,
    deviceTimeZone: knownTimeZone(ask.timeZone),
    now,
    free,
    cache: true,
    known: known.rows,
    defer: ask.defer,
    langs: jobLangsFor(known.lookingFor.langs, locale),
    copy: { words: await loadMessages(locale, "matchReasons"), locale },
  });
  if (!free) return { ranked, jobs: ranked.jobs };
  const { left } = freeMatchesLeft(known.rows.passes, ask.timeZone, now);
  return { ranked, jobs: ranked.jobs.slice(0, left) };
}

// The fit of these board jobs (public ids, at most FIT_MAX_IDS) for this person; jobs the board wouldn't show are
// left out. hasResume false: the person has no resume yet. Free gets only the ones among today's matches.
export async function boardFit(
  db: Db,
  user: Reader,
  publicIds: readonly string[],
  ask: Ask = {},
): Promise<BoardFitResponse> {
  const now = ask.now ?? Date.now();
  const locked = !hasProTools(user.plan);
  const known = await personOf(db, user.id, ask, now);
  if (!known) return { hasResume: false, locked, fits: [] };
  let ids = publicIds.slice(0, FIT_MAX_IDS);
  if (locked) {
    const open = new Set((await matchesOf(db, user, known, 1, ask, now)).jobs.map((job) => job.id));
    ids = ids.filter((id) => open.has(id));
  }
  return { hasResume: true, locked, fits: await fitsOf(db, known, ids, now) };
}

// A Pro search by fit: the closest jobs over every page of the search, not only the one on screen.
async function searchBest(
  db: Db,
  known: Known,
  query: BoardQuery,
  now: number,
): Promise<Omit<BoardBestResponse, "hasResume" | "locked">> {
  const { data, lookingFor, person, weight, prep } = await readerOf(db, known, now);
  // The same jobs the board's own search shows ("nurse london" is a role and a place there too).
  const understood = understand(prep, query);
  const q = understood?.what ?? query.q;
  const found = searchBoard(prep, {
    query: { ...query, page: 1, sort: "new" },
    qRows: await qRowsFor(data, q),
    where: whereTest(prep, understood?.where ?? query.where),
    rank: roleRankOf(q),
    now,
    every: true,
  });
  const near = closestRows(found.every ?? [], quickFit(prep, person, weight), FIT_RANKED);
  const cards = await data.cards(near);
  const fits = new Map<number, BoardFit>();
  for (const row of near) {
    const id = data.scan.id[row]!;
    const card = cards.get(row);
    if (!card) continue;
    const job = jobOfRow(prep, row, publicJobId(id), displayTitle(card.title));
    fits.set(row, jobFit(person, lookingFor, job, weight));
  }
  const ranked = closestRows([...fits.keys()], (row) => fits.get(row)!.score, FIT_RANKED);
  const pages = Math.max(1, Math.ceil(ranked.length / BOARD_PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const rows = ranked.slice((page - 1) * BOARD_PAGE_SIZE, page * BOARD_PAGE_SIZE);
  return {
    jobs: await jobsOfRows(db, prep, rows, found.folded, now),
    fits: rows.map((row) => fits.get(row)!),
    page,
    pages,
    more: 0,
    search: { total: found.total, ranked: ranked.length },
  };
}

// The person's best matches as board rows with their fit, closest first: over every open job, or on Pro over the
// jobs of `query` when it narrows the board.
export async function boardBest(
  db: Db,
  user: Reader,
  page: number,
  ask: Ask = {},
  query: BoardQuery | null = null,
): Promise<BoardBestResponse> {
  const now = ask.now ?? Date.now();
  const locked = !hasProTools(user.plan);
  const none = { locked, fits: [], jobs: [], page: 1, pages: 1, more: 0 };
  const known = await personOf(db, user.id, ask, now);
  if (!known) return { ...none, hasResume: false };
  if (!locked && query && narrows(query))
    return { hasResume: true, locked, ...(await searchBest(db, known, { ...query, page }, now)) };
  const { ranked, jobs } = await matchesOf(db, user, known, page, ask, now);
  const rows = await Promise.all(jobs.map((job) => boardJobById(db, job.id, now)));
  const shown = rows.filter((row): row is BoardJob => row !== null);
  const fits = await fitsOf(
    db,
    known,
    shown.map((job) => job.id),
    now,
  );
  // The dashboard's ranking picks the jobs; the number on each row decides their order here.
  const scoreOf = new Map(fits.map((fit) => [fit.id, fit.score]));
  return {
    hasResume: true,
    locked,
    jobs: shown.sort((a, b) => (scoreOf.get(b.id) ?? -1) - (scoreOf.get(a.id) ?? -1)),
    fits,
    page: ranked.page,
    pages: locked ? 1 : Math.max(1, Math.ceil(ranked.total / ranked.pageSize)),
    // The number the dashboard's own "more with Pro" line gives (jobs-page.tsx).
    more: locked ? Math.max(0, ranked.matching - jobs.length) : 0,
  };
}
