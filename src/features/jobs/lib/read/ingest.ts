import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { jobBoards, jobPacks } from "@/db/schema";
import type { CronContext, CronOutcome } from "@/lib/cron/run";
import { env } from "@/lib/env";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { safeFetch, USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "@/lib/time";
import {
  FeedShapeError,
  parseAshby,
  parseGem,
  parseGreenhouse,
  parseHimalayas,
  parseJobicy,
  parseJobvite,
  parseLever,
  parsePersonio,
  parsePinpoint,
  parseRecruitee,
  parseTeamtailor,
  parseHomerun,
  parseRemoteOk,
  parseUsajobs,
  parseWorkable,
  USAJOBS_PAGE_SIZE,
  workdayListUrl,
  type RawJob,
} from "./parsers";
import { hrmosListUrl } from "./parsers/hrmos";
import { easycruitListUrl, parseEasycruit } from "./parsers/easycruit";
import { pageupFeedUrl, parsePageup } from "./parsers/pageup";
import { parseSoftgarden, softgardenListUrl } from "./parsers/softgarden";
import { jazzhrCompanyName, jazzhrListUrl, parseJazzhr } from "./parsers/jazzhr";
import { withPlace } from "./parsers/shared";
import { jobscoreCompanyName, jobscoreFeedUrl, parseJobscore } from "./parsers/jobscore";
import { phenomSite, SF_HOST, workdayBoard } from "./careers";
import { phenomSearchUrl } from "./parsers/phenom";
import { sfSearchUrl } from "./parsers/successfactors";
import { hirehiveListUrl, parseHirehive } from "./parsers/hirehive";
import { manatalListUrl, parseManatal } from "./parsers/manatal";
import { parseZoho, zohoCompanyName, zohoRssUrl } from "./parsers/zoho";
import { readRegister, readTrudvsem, type RegisterFetch } from "./registers";
import { robotsAllows } from "./robots";
import { noteBoardsRead, readStoredCounts, rebuildMatchIndex } from "../match/match-index";
import { readHrmos } from "./hrmos";
import { readTalentsoft } from "./talentsoft";
import { talentsoftHost, talentsoftListUrl } from "./parsers/talentsoft";
import { readPhenom } from "./phenom";
import { readSuccessFactors } from "./successfactors";
import { readWorkdayPosts, type WorkdayPosts } from "./workday-posts";
import { fullReadDay, isShardStop, onItsDay, readWorkday, WORKDAY_LIMITS } from "./workday";
import {
  refreshVisaRegisters,
  VISA_REFRESH_AFTER_MS,
  visaCheckedAt,
} from "../facts/visa-registers";
import { BOARD_SEEDS, STAPPLY_SEEDS, WORLDWIDE_SEEDS } from "./seeds";
import { stapplyReads, WHOLE_FILES } from "./stapply";
import {
  boardFailed,
  dueAgain,
  FEED_TOKEN,
  feedTokens,
  jobRoom,
  jobsFileStats,
  openDedupeKeys,
  refreshSkillWeights,
  saveJobs,
  STORE_LIMITS,
  storedHashes,
  syncBoards,
  tidyJobs,
  type DedupeKeys,
  type JobRoom,
  type SaveOptions,
  type SaveStats,
} from "../store/store";
import { toMinutes } from "../store/codes";
import {
  BOARD_SOURCES,
  FEED_SOURCES,
  REGISTER_SOURCES,
  type BoardSeed,
  type BoardSource,
  type FeedSource,
  type JobSourceId,
  type RegisterSource,
} from "../types";

export const INGEST_LIMITS = {
  maxBytes: 24 * 1024 * 1024,
  timeoutMs: 25_000,
  // On GitHub, where there is memory for it: SpaceX's and Anduril's boards are over 40 MB with their post text, and
  // were skipped as too large until 2026-12-20.
  ciMaxBytes: 128 * 1024 * 1024,
  ciTimeoutMs: 90_000,
  // A SuccessFactors site's job feed: Wipro's took 105 s (2026-12-22).
  sfFeedMs: 4 * MINUTE_MS,
  // robots.txt is the first request to an employer's own site: one that is down holds its worker this long.
  robotsMs: 15_000,
  // More workers would outrun the 5-connection database pool.
  workers: 4,
  // Workers a Workday site may hold while other boards wait; it spends most of a read waiting on its own host.
  workdayWorkers: 2,
  refreshAfterMs: 20 * HOUR_MS,
  // A Workday site costs a request per 20 jobs listed and one per new post, so it's read every other day.
  workdayRefreshAfterMs: 44 * HOUR_MS,
  // CI only: a Workday site is read on its own every other day (workday.ts onItsDay), or when this old, after a day the
  // run missed or a read cut short. Every site due on the same day took wd3 115 minutes (2026-12-21).
  workdayOffDayAfterMs: 60 * HOUR_MS,
  // CI only: a site with no new job for this long is read every third day, so the hosts' time goes to the sites that
  // change. A job closes after two reads without it (STORE_LIMITS.missedRunsToClose), so within a week there too.
  quietAfterMs: 45 * DAY_MS,
  quietRefreshAfterMs: 68 * HOUR_MS,
  himalayasPages: 10,
  // CI only: every new job, then, with a key, one 4-day slice of the last 60 days, the next one each day: every job is
  // seen again within 15 days. 20 jobs and 1 s a page: a busy day posts about 4,400, so up to 18 minutes.
  himalayasSliceMs: 4 * DAY_MS,
  himalayasSlices: 15,
  himalayasMs: 20 * MINUTE_MS,
  jobicyPages: 25,
  // 500 a page; the API answers at most 10,000 rows a query.
  usajobsPages: 20,
  // The closing rebuild's finishing passes, within a cron call's last minute.
  finishMs: 15_000,
} as const;

export const answerLimits = (ci: boolean) =>
  ci
    ? { maxBytes: INGEST_LIMITS.ciMaxBytes, timeoutMs: INGEST_LIMITS.ciTimeoutMs }
    : { maxBytes: INGEST_LIMITS.maxBytes, timeoutMs: INGEST_LIMITS.timeoutMs };

// One connection per worker and the feed reader, or postgres.js pipelines queries and the pooler loses replies.
export const ingestConnections = (workers: number) => workers + 1;

// Lever's robots.txt asks for 1 s and Himalayas allows 60/min; the rest get a gentle pace.
export const HOST_SPACING_MS: Record<string, number> = {
  "boards-api.greenhouse.io": 300,
  "api.lever.co": 1_000,
  "api.ashbyhq.com": 500,
  "apply.workable.com": 3_000,
  "recruitee.com": 1_000,
  "jobs.personio.de": 1_000,
  "api.gem.com": 500,
  "pinpointhq.com": 1_000,
  // Jobvite refused a second feed 5 s after a large one, never at 15 s.
  "app.jobvite.com": 15_000,
  // Every Teamtailor careers site is its own subdomain; paced as one service, as Recruitee and Personio are.
  "teamtailor.com": 1_000,
  "feed.homerun.co": 1_000,
  // Every JazzHR employer is its own subdomain of applytojob.com (robots.txt allows all but /cb); paced as one service.
  "applytojob.com": 500,
  "zohorecruit.com": 1_000,
  "zohorecruit.in": 1_000,
  "zohorecruit.eu": 1_000,
  "zohorecruit.com.au": 1_000,
  "careers.jobscore.com": 1_000,
  // Lever's EU instance, the same Postings API (robots.txt `Crawl-delay: 1`).
  "api.eu.lever.co": 1_000,
  // Manatal's Career Page Public API (no robots.txt): one host for every careers page.
  "api.careers-page.com": 1_000,
  // HRMOS (no robots.txt): one host for every company's careers page.
  "hrmos.co": 1_000,
  // Every HireHive careers site is its own subdomain (robots.txt allows all); paced as one service.
  "hirehive.com": 1_000,
  // Every softgarden and EasyCruit board is its own subdomain, and every PageUp one a path on one host; each paced as
  // one service.
  "softgarden.io": 1_000,
  "easycruit.com": 1_000,
  "careers.pageuppeople.com": 1_500,
  "jobsearch.api.jobtechdev.se": 1_000,
  "data.mpsv.cz": 1_000,
  "teaching-vacancies.service.gov.uk": 1_000,
  "api.seasonaljobs.dol.gov": 2_000,
  "free.taiwanjobs.gov.tw": 1_500,
  "www.jobs.nhs.uk": 1_000,
  "opendata.trudvsem.ru": 1_000,
  "himalayas.app": 1_000,
  "remoteok.com": 1_000,
  "jobicy.com": 2_000,
  "data.usajobs.gov": 1_000,
  // A SAP SuccessFactors career site is the employer's own host (jobs.example.com): each is paced alone at the 1 s
  // fallback, one request at a time, and collector 6 reads a few sites side by side (docs/job-files.md, "Collectors").
  // Every Workday tenant is its own host, read one request at a time (owner decision 2026-11-22).
  "*.myworkdayjobs.com": 1_500,
};

export function paceKey(hostname: string, spacing: Record<string, number>): string {
  if (hostname in spacing) return hostname;
  const service = Object.keys(spacing).find(
    (key) => !key.startsWith("*.") && hostname.endsWith(`.${key}`),
  );
  return service ?? hostname;
}

function gapOf(hostname: string, spacing: Record<string, number>, fallback: number): number {
  const key = paceKey(hostname, spacing);
  if (key in spacing) return spacing[key]!;
  const each = Object.keys(spacing).find(
    (rule) => rule.startsWith("*.") && hostname.endsWith(rule.slice(1)),
  );
  return each ? spacing[each]! : fallback;
}

export type IngestOptions = {
  db?: Db;
  seeds?: readonly BoardSeed[];
  maxBoards?: number;
  feeds?: boolean;
  himalayasPages?: number;
  spacing?: Record<string, number>;
  workers?: number;
  visa?: boolean;
  // How long the closing rebuild may spend finishing rows the compact-jobs migration copied.
  finishMs?: number;
  // False when a later step rebuilds the index anyway: each rebuild reads every open job out of the database.
  rebuild?: boolean;
  // One line per phase and per board, for a run's log.
  progress?: (line: string) => void;
  // Workday paced per shard (wd1, wd5, ...): one request at a time each, however many tenants it serves. On by default
  // with the CI job database.
  workdayShardPace?: boolean;
  // Every Workday site's whole list now, read lately or not (the stalest first), instead of a seventh of them a day.
  workdayAll?: boolean;
  // Every board now, read lately or not (the stalest first): a one-off catch-up, e.g. after a run left jobs out.
  everyBoard?: boolean;
  // A collector of the daily matrix (collect.ts): reads only its own boards and feeds and hands each read to the sink
  // (a file) instead of the database; the merge job saves them. No visa refresh, tidy, weights or index here.
  collect?: { sink: IngestSink; only: (source: JobSourceId, token: string) => boolean };
};

// Where a read goes: the database (saveJobs and friends), or a collector's file.
export type IngestSink = {
  save: (
    scope: { source: JobSourceId; board: string },
    raws: RawJob[],
    now: number,
    options: SaveOptions,
  ) => Promise<SaveStats>;
  failed: (
    source: JobSourceId,
    token: string,
    status: "not_found" | "failed",
    now: number,
  ) => Promise<number>;
  dueAgain: (source: JobSourceId, token: string, at: number) => Promise<void>;
};

export const databaseSink = (db: Db): IngestSink => ({
  save: (scope, raws, now, options) => saveJobs(db, scope, raws, now, options),
  failed: (source, token, status, now) => boardFailed(db, source, token, status, now),
  dueAgain: (source, token, at) => dueAgain(db, source, token, at),
});

// The MPSV register links each vacancy to the Labour Office portal's page for it (parsers/mpsv.ts mpsvDetailUrl), an
// address the portal builds in the browser; three were opened on 18 Dec 2026 and each showed its vacancy.
const MPSV_LINK_CHECKED: boolean = true;

const SOURCE_HOSTS: Record<
  Exclude<BoardSource, "workday" | "successfactors" | "phenom" | "talentsoft">,
  string
> = {
  greenhouse: "boards-api.greenhouse.io",
  lever: "api.lever.co",
  ashby: "api.ashbyhq.com",
  workable: "apply.workable.com",
  recruitee: "recruitee.com",
  personio: "jobs.personio.de",
  gem: "api.gem.com",
  pinpoint: "pinpointhq.com",
  jobvite: "app.jobvite.com",
  teamtailor: "teamtailor.com",
  homerun: "feed.homerun.co",
  jazzhr: "applytojob.com",
  zoho: "zohorecruit.com",
  levereu: "api.eu.lever.co",
  jobscore: "careers.jobscore.com",
  manatal: "api.careers-page.com",
  hirehive: "hirehive.com",
  softgarden: "softgarden.io",
  pageup: "careers.pageuppeople.com",
  easycruit: "easycruit.com",
  hrmos: "hrmos.co",
};

function boardHost(source: BoardSource, token: string): string {
  if (source === "jazzhr") return `${token}.applytojob.com`;
  if (source === "zoho") return token.split("/")[0] ?? token;
  if (source === "successfactors") return token;
  if (source === "talentsoft") return talentsoftHost(token);
  if (source === "phenom") return token.split("/")[0] ?? token;
  if (source !== "workday") return SOURCE_HOSTS[source];
  try {
    return workdayBoard(token).host;
  } catch {
    return token;
  }
}

const WORKDAY_HOST = /^[a-z0-9-]+\.(wd\d{1,4})\.myworkdayjobs\.com$/i;

// A Workday tenant's shard, wd1 or wd5: the unit a challenge stops.
export function workdayShard(host: string): string | null {
  return WORKDAY_HOST.exec(host)?.[1]?.toLowerCase() ?? null;
}

export function pacer(spacing: Record<string, number>, fallback: number, shardPace = false) {
  const nextAt = new Map<string, number>();
  const keyOf = (hostname: string) => {
    const shard = shardPace ? workdayShard(hostname) : null;
    return shard ? `${shard}.myworkdayjobs.com` : paceKey(hostname, spacing);
  };
  const wait = async (url: URL) => {
    const key = keyOf(url.hostname);
    const gap = gapOf(url.hostname, spacing, fallback);
    const now = Date.now();
    const at = Math.max(now, nextAt.get(key) ?? 0);
    nextAt.set(key, at + gap);
    if (at > now) await new Promise((resolve) => setTimeout(resolve, at - now));
  };
  wait.readyAt = (host: string) => nextAt.get(keyOf(host)) ?? 0;
  return wait;
}

type Pace = ReturnType<typeof pacer>;

// A Phenom site lists every job on every read (its search isn't by date), so it waits two days too, as an HRMOS page and
// a Talentsoft site do.
const refreshAfter = (source: BoardSource) =>
  source === "workday" || source === "phenom" || source === "hrmos" || source === "talentsoft"
    ? INGEST_LIMITS.workdayRefreshAfterMs
    : INGEST_LIMITS.refreshAfterMs;

// The boards whose newest job is older than quietAfterMs, or that list none. Workday's stay out: their day read is a
// page or two, and their whole list has its own weekday.
async function quietBoards(db: Db, now: number): Promise<Set<number>> {
  const rows = await db
    .select({ id: jobBoards.id })
    .from(jobBoards)
    .leftJoin(jobPacks, eq(jobPacks.board, jobBoards.id))
    .where(and(eq(jobBoards.lastStatus, "ok"), ne(jobBoards.source, "workday")))
    .groupBy(jobBoards.id)
    .having(
      sql`coalesce(max((select max(at) from unnest(${jobPacks.posted}) as at)), 0) < ${toMinutes(now - INGEST_LIMITS.quietAfterMs)}`,
    );
  return new Set(rows.map((row) => row.id));
}

const QUEUE_LOOKAHEAD = 50;

function takeBoard<T extends { source: string; token: string }>(
  queue: T[],
  pace: Pace,
  workday: boolean,
): T | undefined {
  let best = -1;
  let bestAt = Number.POSITIVE_INFINITY;
  const now = Date.now();
  for (let i = 0, looked = 0; i < queue.length && looked < QUEUE_LOOKAHEAD; i++) {
    const board = queue[i]!;
    if (board.source === "workday" && !workday) continue;
    looked += 1;
    const at = pace.readyAt(boardHost(board.source as BoardSource, board.token));
    if (at <= now) {
      best = i;
      break;
    }
    if (at < bestAt) {
      bestAt = at;
      best = i;
    }
  }
  return best === -1 ? undefined : queue.splice(best, 1)[0];
}

async function getText(
  url: URL,
  kind: "json" | "xml" | "text" | "html",
  pace: Pace,
  deadline: number,
  json?: unknown,
  headers?: Record<string, string>,
  timeoutMs?: number,
) {
  await pace(url);
  const limits = answerLimits(STORE_LIMITS.worldwide);
  const res = await safeFetch(url, {
    kind,
    deadline,
    ...limits,
    timeoutMs: timeoutMs ?? limits.timeoutMs,
    json,
    headers,
  });
  return res.body;
}

async function getJson(
  url: URL,
  pace: Pace,
  deadline: number,
  json?: unknown,
  headers?: Record<string, string>,
): Promise<unknown> {
  const body = await getText(url, "json", pace, deadline, json, headers);
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new FeedShapeError(url.hostname);
  }
}

// Recruitee and Personio put the company in the host name, so a token must be one DNS label.
const HOST_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function hostLabel(token: string): string {
  if (!HOST_LABEL.test(token)) throw new FeedShapeError(`bad token ${token}`);
  return token;
}

const ZOHO_HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.zohorecruit\.(?:com|in|eu|com\.au)$/;

// A Jobvite company id, as its careers page and feed links carry it.
const JOBVITE_ID = /^[A-Za-z0-9]{4,20}$/;

export function boardUrl(source: BoardSource, token: string): URL {
  const name = encodeURIComponent(token);
  switch (source) {
    case "greenhouse":
      return new URL(`https://boards-api.greenhouse.io/v1/boards/${name}/jobs?content=true`);
    case "lever":
      return new URL(`https://api.lever.co/v0/postings/${name}?mode=json`);
    case "ashby":
      // With the salary summary each posting shows (parsers/ashby.ts ashbyPay).
      return new URL(
        `https://api.ashbyhq.com/posting-api/job-board/${name}?includeCompensation=true`,
      );
    case "workable":
      return new URL(`https://apply.workable.com/api/v1/widget/accounts/${name}?details=true`);
    case "recruitee":
      return new URL(`https://${hostLabel(token)}.recruitee.com/api/offers/`);
    case "personio":
      return new URL(`https://${hostLabel(token)}.jobs.personio.de/xml?language=en`);
    case "gem":
      return new URL(`https://api.gem.com/job_board/v0/${name}/job_posts/`);
    case "pinpoint":
      return new URL(`https://${hostLabel(token)}.pinpointhq.com/postings.json`);
    case "jobvite":
      if (!JOBVITE_ID.test(token)) throw new FeedShapeError(`bad token ${token}`);
      return new URL(`https://app.jobvite.com/CompanyJobs/Xml.aspx?c=${token}`);
    case "teamtailor":
      // 200 a page: the store keeps a non-startup board's newest 200 (the feed's default is 100).
      return new URL(`https://${hostLabel(token)}.teamtailor.com/jobs.rss?per_page=200`);
    case "homerun":
      return new URL(`https://feed.homerun.co/${hostLabel(token)}`);
    case "jazzhr":
      return new URL(jazzhrListUrl(hostLabel(token)));
    case "zoho": {
      // "{company}.zohorecruit.{com,in,eu,com.au}/{portal}"
      const [host, portal = "Careers", ...more] = token.split("/");
      if (
        !host ||
        more.length > 0 ||
        !ZOHO_HOST.test(host) ||
        !/^[A-Za-z0-9_-]{1,60}$/.test(portal)
      )
        throw new FeedShapeError(`bad token ${token}`);
      return new URL(zohoRssUrl(host, portal));
    }
    case "jobscore":
      return new URL(jobscoreFeedUrl(hostLabel(token)));
    case "levereu":
      return new URL(`https://api.eu.lever.co/v0/postings/${name}?mode=json`);
    case "phenom":
      // The site's host and its region and language: "careers.example.com/global/en"
      return new URL(phenomSearchUrl(phenomSite(token)));
    case "hrmos":
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(token)) throw new FeedShapeError(`bad token ${token}`);
      return new URL(hrmosListUrl(token));
    case "successfactors":
      // The career site's host: "jobs.example.com"
      if (!SF_HOST.test(token)) throw new FeedShapeError(`bad token ${token}`);
      return new URL(sfSearchUrl(token));
    case "manatal":
      return new URL(manatalListUrl(hostLabel(token)));
    case "hirehive":
      return new URL(hirehiveListUrl(hostLabel(token)));
    case "softgarden":
      return new URL(softgardenListUrl(hostLabel(token)));
    case "easycruit":
      return new URL(easycruitListUrl(hostLabel(token)));
    case "talentsoft":
      return new URL(talentsoftListUrl(hostLabel(token)));
    case "pageup":
      // The employer's client number: "541"
      if (!/^\d{1,6}$/.test(token)) throw new FeedShapeError(`bad token ${token}`);
      return new URL(pageupFeedUrl(token));
    case "workday":
      return workdayListUrl(workdayBoard(token));
  }
}

type BoardRead = { raws: RawJob[]; partial: boolean; incremental?: boolean; shardStop?: boolean };

// What one run shares across its boards: robots.txt by host, and each Workday shard's post budget.
type RunState = {
  robots: Map<string, Promise<string | null>>;
  shardPosts: Map<string, { left: number }>;
  worldwide: boolean;
  workdayAll: boolean;
  // Posts of the run's Workday sites from a file.
  workdayPosts: () => Promise<WorkdayPosts | null>;
};

const newRunState = (worldwide: boolean, workdayAll = false): RunState => ({
  workdayPosts: async () => null,
  robots: new Map(),
  shardPosts: new Map(),
  worldwide,
  workdayAll,
});

// Careers pages on the employer's own host, where the employer can close robots.txt to everyone (Teamtailor and Pinpoint
// ones do). Asked on the board's weekday, before its first read, and each day while its last read failed, also when its
// jobs come from Stapply's file: one that forbids us is asked again but not read. The systems with one host for all are checked by hand (docs/job-sources.md).
const EMPLOYER_HOSTS: ReadonlySet<BoardSource> = new Set([
  "teamtailor",
  "pinpoint",
  "recruitee",
  "personio",
  "zoho",
  "hirehive",
  "jazzhr",
]);

// robots.txt, once a run per host; a missing file, or a web page in its place, allows all.
async function hostAllows(url: URL, pace: Pace, deadline: number, run: RunState) {
  let pending = run.robots.get(url.host);
  if (!pending) {
    pending = getText(
      new URL("/robots.txt", url),
      "text",
      pace,
      deadline,
      undefined,
      undefined,
      INGEST_LIMITS.robotsMs,
    ).catch((error) => {
      if (
        error instanceof JobReadError &&
        (error.reason === "not_found" || error.detail === "text/html")
      )
        return null;
      throw error;
    });
    run.robots.set(url.host, pending);
  }
  const body = await pending;
  return body === null || robotsAllows(body, USER_AGENT.split("/")[0]!, url.pathname);
}

async function readBoard(
  db: Db,
  source: BoardSource,
  token: string,
  company: string,
  pace: Pace,
  deadline: number,
  run: RunState,
  readBefore: number | null,
): Promise<BoardRead> {
  if (source === "workday") {
    const board = workdayBoard(token);
    const shard = workdayShard(board.host) ?? board.host;
    let posts = run.shardPosts.get(shard);
    if (!posts && run.worldwide) {
      posts = { left: WORKDAY_LIMITS.postsPerShard };
      run.shardPosts.set(shard, posts);
    }
    const now = Date.now();
    return readWorkday(
      board,
      company,
      {
        json: (url, body) => getJson(url, pace, deadline, body),
        text: (url) => getText(url, "text", pace, deadline),
      },
      (ids) => storedHashes(db, { source: "workday", board: token }, ids),
      {
        readAt: now,
        deadline,
        // CI: the newest jobs daily, the whole list on the site's weekday.
        full: !run.worldwide || run.workdayAll || fullReadDay(token, now, readBefore),
        posts,
        robots: run.robots,
        filed: run.workdayPosts,
      },
    );
  }
  if (source === "phenom") {
    const url = boardUrl(source, token);
    if (!(await hostAllows(url, pace, deadline, run)))
      throw new JobReadError("blocked", { detail: "robots" });
    const { raws, incremental } = await readPhenom(
      phenomSite(token),
      company,
      { text: (page) => getText(page, "html", pace, deadline) },
      deadline,
    );
    return { raws, partial: false, incremental };
  }
  if (source === "hrmos" || source === "talentsoft") {
    const url = boardUrl(source, token);
    if (!(await hostAllows(url, pace, deadline, run)))
      throw new JobReadError("blocked", { detail: "robots" });
    const read = source === "hrmos" ? readHrmos : readTalentsoft;
    const { raws, incremental } = await read(
      token,
      company,
      { text: (page) => getText(page, "html", pace, deadline) },
      deadline,
    );
    return { raws, partial: false, incremental };
  }
  if (source === "successfactors") {
    const url = boardUrl(source, token);
    if (!(await hostAllows(url, pace, deadline, run)))
      throw new JobReadError("blocked", { detail: "robots" });
    const now = Date.now();
    const { raws, partial, incremental } = await readSuccessFactors(
      url.hostname,
      company,
      {
        text: (page) => getText(page, "html", pace, deadline),
        feed: (page) =>
          getText(page, "xml", pace, deadline, undefined, undefined, INGEST_LIMITS.sfFeedMs),
      },
      (ids) => storedHashes(db, { source, board: token }, ids),
      // CI: the newest jobs daily, the whole list on the site's own weekday.
      {
        deadline,
        full: !run.worldwide || run.workdayAll || fullReadDay(token, now, readBefore),
      },
    );
    return { raws, partial, incremental };
  }
  return {
    raws: await readList(source, token, company, pace, deadline, run),
    partial: false,
  };
}

async function readList(
  source: Exclude<BoardSource, "workday" | "successfactors" | "phenom" | "hrmos" | "talentsoft">,
  token: string,
  company: string,
  pace: Pace,
  deadline: number,
  run: RunState,
): Promise<RawJob[]> {
  const url = boardUrl(source, token);
  switch (source) {
    case "greenhouse":
      return parseGreenhouse(await getJson(url, pace, deadline), company);
    case "lever":
      return parseLever(await getJson(url, pace, deadline), company);
    case "ashby":
      return parseAshby(await getJson(url, pace, deadline), company);
    case "workable":
      return parseWorkable(await getJson(url, pace, deadline), company, token);
    case "recruitee":
      return parseRecruitee(await getJson(url, pace, deadline), company, token);
    case "personio":
      return parsePersonio(await getText(url, "xml", pace, deadline), company, url.hostname);
    case "gem":
      return parseGem(await getJson(url, pace, deadline), company);
    case "pinpoint":
      return parsePinpoint(await getJson(url, pace, deadline), company, url.hostname);
    case "jobvite":
      return parseJobvite(await getText(url, "xml", pace, deadline), company, token);
    case "teamtailor":
      return parseTeamtailor(await getText(url, "xml", pace, deadline), company);
    case "homerun":
      return parseHomerun(await getText(url, "xml", pace, deadline), company);
    case "jazzhr": {
      if (!(await hostAllows(url, pace, deadline, run)))
        throw new JobReadError("blocked", { detail: "robots" });
      const html = await getText(url, "html", pace, deadline);
      return parseJazzhr(html, jazzhrCompanyName(html) ?? company);
    }
    case "zoho": {
      const xml = await getText(url, "xml", pace, deadline);
      return parseZoho(xml, zohoCompanyName(xml) ?? company);
    }
    case "levereu":
      return parseLever(await getJson(url, pace, deadline), company);
    case "jobscore": {
      const json = await getJson(url, pace, deadline);
      return parseJobscore(json, jobscoreCompanyName(json) ?? company);
    }
    case "manatal":
      return parseManatal(await getJson(url, pace, deadline), company, token);
    case "hirehive":
      return parseHirehive(await getJson(url, pace, deadline), company, url.hostname);
    case "softgarden":
    case "pageup":
    case "easycruit": {
      if (!(await hostAllows(url, pace, deadline, run)))
        throw new JobReadError("blocked", { detail: "robots" });
      if (source === "softgarden")
        return parseSoftgarden(await getText(url, "html", pace, deadline), company, url.hostname);
      const xml = await getText(url, "xml", pace, deadline);
      return source === "pageup"
        ? parsePageup(xml, company, token)
        : parseEasycruit(xml, company, url.hostname);
    }
  }
}

type Totals = SaveStats & {
  boards: number;
  boardsFailed: number;
  boardsTimedOut: number;
  boardsPartial: number;
  feeds: number;
  feedsFailed: number;
};

function add(totals: Totals, stats: SaveStats) {
  totals.added += stats.added;
  totals.updated += stats.updated;
  totals.seen += stats.seen;
  totals.duplicates += stats.duplicates;
  totals.closed += stats.closed;
  totals.skipped += stats.skipped;
}

function shardOf(token: string): string | null {
  try {
    return workdayShard(workdayBoard(token).host);
  } catch {
    return null;
  }
}

function failureStatus(error: unknown): "not_found" | "failed" {
  return error instanceof JobReadError && error.reason === "not_found" ? "not_found" : "failed";
}

type UsajobsAccess = { key: string; email: string };

// USAJOBS stays off until the owner sets the key and the email it was registered with (docs/setup.md 10f).
function usajobsAccess(): UsajobsAccess | null {
  const { USAJOBS_API_KEY: key, USAJOBS_EMAIL: email } = env();
  return key && email ? { key, email } : null;
}

export function usajobsUrl(page: number): URL {
  const url = new URL("https://data.usajobs.gov/api/Search");
  url.search = new URLSearchParams({
    WhoMayApply: "Public",
    DatePosted: "30",
    SortField: "opendate",
    SortDirection: "desc",
    Fields: "full",
    ResultsPerPage: String(USAJOBS_PAGE_SIZE),
    Page: String(page),
  }).toString();
  return url;
}

async function readUsajobs(access: UsajobsAccess, pace: Pace, deadline: number) {
  // The API's own rule: the registered email as the user agent, and the key.
  const headers = { "user-agent": access.email, "authorization-key": access.key };
  const raws: RawJob[] = [];
  for (let page = 1; page <= INGEST_LIMITS.usajobsPages && Date.now() < deadline; page++) {
    const result = parseUsajobs(
      await getJson(usajobsUrl(page), pace, deadline, undefined, headers),
    );
    raws.push(...result.jobs);
    if (result.count < USAJOBS_PAGE_SIZE || page * USAJOBS_PAGE_SIZE >= result.total) break;
  }
  return raws;
}

// The feed is newest first, and a cursor is a place in it, "time|id": a walk can start at any time. `within`: the slice
// read whole, so a job we hold from then that it left out has closed (they close about 4 in 10 before their end date).
export async function readHimalayas(
  get: (url: URL) => Promise<unknown>,
  lastFetchedAt: number | null,
  now: number,
  deadline: number,
  keyed: boolean,
): Promise<{ raws: RawJob[]; within?: readonly [number, number] }> {
  const raws: RawJob[] = [];
  const until = Math.min(deadline, now + INGEST_LIMITS.himalayasMs);
  // Back from one time to another, and how far it got: the newest job of the last page, so one odd date can't jump.
  const walk = async (from: number, to: number) => {
    let cursor: string | null =
      from === now ? "" : Buffer.from(`${new Date(from).toISOString()}|0`).toString("base64url");
    let at = from;
    while (cursor !== null && at > to && Date.now() < until) {
      const url = new URL("https://himalayas.app/jobs/api?limit=20");
      if (cursor) url.searchParams.set("cursor", cursor);
      const page = parseHimalayas(await get(url));
      raws.push(...page.jobs);
      cursor = page.jobs.length > 0 ? page.nextCursor : null;
      if (cursor) at = Math.min(at, Math.max(...page.jobs.map((job) => job.postedAt ?? at)));
    }
    return at;
  };
  await walk(now, (lastFetchedAt ?? now - DAY_MS) - 6 * HOUR_MS);
  // Without a key they allow less and don't say how much (429 after 416 pages, 2026-12-22): only the new jobs, and as
  // nothing then says which older ones closed, none is kept past 30 days.
  if (!keyed) return { raws, within: [0, now - STORE_LIMITS.feedMaxAgeMs] };
  const { himalayasSliceMs: slice, himalayasSlices: slices } = INGEST_LIMITS;
  const from = now - (Math.floor(now / DAY_MS) % slices) * slice;
  try {
    const reached = await walk(from, from - slice);
    // A job changed meanwhile has moved to the front.
    await walk(now, now - HOUR_MS);
    return Date.now() < until ? { raws, within: [reached, from] } : { raws };
  } catch (error) {
    log.warn("jobs.himalayas_cut", { jobs: raws.length }, error);
    return { raws };
  }
}

async function readFeed(
  source: FeedSource,
  lastFetchedAt: number | null,
  pace: Pace,
  deadline: number,
  himalayasPages: number,
): Promise<RawJob[]> {
  if (source === "remoteok") {
    return parseRemoteOk(await getJson(new URL("https://remoteok.com/api"), pace, deadline));
  }
  if (source === "usajobs") {
    const access = usajobsAccess();
    return access ? readUsajobs(access, pace, deadline) : [];
  }
  const raws: RawJob[] = [];
  let cursor: string | null = null;
  if (source === "himalayas") {
    for (let page = 0; page < himalayasPages && Date.now() < deadline; page++) {
      const url = new URL("https://himalayas.app/jobs/api?limit=20");
      if (cursor) url.searchParams.set("cursor", cursor);
      const result = parseHimalayas(await getJson(url, pace, deadline));
      raws.push(...result.jobs);
      cursor = result.nextCursor;
      if (!cursor || result.jobs.length === 0) break;
    }
    return raws;
  }
  // A day of overlap, so a job published during the last pass's 3-hour delay isn't missed.
  const seenUpTo = lastFetchedAt === null ? Number.NEGATIVE_INFINITY : lastFetchedAt - DAY_MS;
  for (let page = 0; page < INGEST_LIMITS.jobicyPages && Date.now() < deadline; page++) {
    const url = new URL("https://jobicy.com/api/jobs?count=100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const result = parseJobicy(await getJson(url, pace, deadline));
    raws.push(...result.jobs);
    cursor = result.nextCursor;
    const oldest = Math.min(...result.jobs.map((job) => job.postedAt ?? Number.POSITIVE_INFINITY));
    if (!cursor || result.jobs.length === 0 || oldest < seenUpTo) break;
  }
  return raws;
}

function checkStatus(res: Response) {
  if (res.status === 404 || res.status === 410) throw new JobReadError("not_found");
  if (!res.ok) throw new JobReadError("unreachable", { detail: `http_${res.status}` });
}

async function getBytes(url: URL, pace: Pace, maxBytes: number): Promise<Buffer> {
  await pace(url);
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(180_000),
  });
  checkStatus(res);
  if (Number(res.headers.get("content-length")) > maxBytes) throw new JobReadError("too_large");
  const body = Buffer.from(await res.arrayBuffer());
  if (body.length > maxBytes) throw new JobReadError("too_large");
  return body;
}

// A minute without a byte ends the read; the register asks again from where it stopped.
const STALL_MS = 60_000;

async function getRange(url: URL, pace: Pace, deadline: number, from: number) {
  await pace(url);
  const stop = new AbortController();
  // Raced, as a stalled body may never notice the abort.
  const within = async <T>(work: Promise<T>): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      const ms = Math.max(0, Math.min(STALL_MS, deadline - Date.now()));
      timer = setTimeout(() => reject(new JobReadError("timeout")), ms);
    });
    try {
      return await Promise.race([work, late]);
    } catch (error) {
      stop.abort();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
  const res = await within(
    fetch(url, {
      headers: {
        "user-agent": USER_AGENT,
        "accept-encoding": "identity",
        range: from < 0 ? `bytes=${from}` : `bytes=${from}-`,
      },
      signal: stop.signal,
    }),
  );
  checkStatus(res);
  const size = Number(/\/(\d+)$/.exec(res.headers.get("content-range") ?? "")?.[1]);
  const reader = res.body?.getReader();
  if (res.status !== 206 || !size || !reader) {
    stop.abort();
    throw new JobReadError("unreachable", { detail: "no_range" });
  }
  const body = async function* () {
    try {
      for (;;) {
        const { done, value } = await within(reader.read());
        if (done) return;
        yield value;
      }
    } finally {
      stop.abort();
    }
  };
  return { size, body: body() };
}

export function registerFetch(pace: Pace, deadline: number): RegisterFetch {
  return {
    json: (url) => getJson(url, pace, deadline),
    text: (url, kind) => getText(url, kind, pace, deadline),
    bytes: (url, maxBytes) => getBytes(url, pace, maxBytes),
    range: (url, from) => getRange(url, pace, deadline, from),
  };
}

const isRegister = (source: string): source is RegisterSource =>
  (REGISTER_SOURCES as readonly string[]).includes(source);

async function readFeeds(
  db: Db,
  sink: IngestSink,
  pace: Pace,
  now: number,
  deadline: number,
  himalayasPages: number,
  totals: Totals,
  failed: string[],
  dedupe: DedupeKeys | undefined,
  room: JobRoom | undefined,
  only: ((source: JobSourceId, token: string) => boolean) | undefined,
  worldwide: boolean,
): Promise<void> {
  const sources: JobSourceId[] = [...FEED_SOURCES, ...(worldwide ? REGISTER_SOURCES : [])];
  const due = await db
    .select({
      source: jobBoards.source,
      token: jobBoards.token,
      lastFetchedAt: jobBoards.lastFetchedAt,
    })
    .from(jobBoards)
    .where(inArray(jobBoards.source, sources));
  for (const feed of due) {
    const boards = feedTokens(feed.source);
    if (feed.token !== boards[0] || (only && !only(feed.source, feed.token))) continue;
    if (feed.lastFetchedAt !== null && now - feed.lastFetchedAt < INGEST_LIMITS.refreshAfterMs)
      continue;
    if (feed.source === "usajobs" && !usajobsAccess()) continue;
    if (feed.source === "mpsv" && !MPSV_LINK_CHECKED) continue;
    if (Date.now() >= deadline) return;
    const source = feed.source as FeedSource | RegisterSource;
    try {
      // A register is read whole: saved as a snapshot, so what it dropped closes.
      const get = registerFetch(pace, deadline);
      const key = env().HIMALAYAS_API_KEY;
      const headers = key ? { Authorization: `Bearer ${key}` } : undefined;
      const himalayas =
        source === "himalayas" && worldwide
          ? await readHimalayas(
              (url) => getJson(url, pace, deadline, undefined, headers),
              feed.lastFetchedAt,
              Date.now(),
              deadline,
              key !== undefined,
            )
          : null;
      const lists =
        source === "trudvsem"
          ? await readTrudvsem(get, Date.now(), deadline)
          : new Map([
              [
                FEED_TOKEN,
                himalayas
                  ? himalayas.raws
                  : isRegister(source)
                    ? await readRegister(source, get, Date.now(), deadline)
                    : await readFeed(source, feed.lastFetchedAt, pace, deadline, himalayasPages),
              ],
            ]);
      for (const board of boards) {
        add(
          totals,
          await sink.save({ source, board }, lists.get(board) ?? [], Date.now(), {
            snapshot: isRegister(source),
            within: himalayas?.within,
            dedupe,
            room,
          }),
        );
        // Let go as it is written.
        lists.delete(board);
      }
      totals.feeds += 1;
    } catch (error) {
      totals.feedsFailed += 1;
      failed.push(source);
      log.warn("jobs.feed_failed", {
        source,
        reason:
          error instanceof JobReadError
            ? error.reason
            : error instanceof Error
              ? error.name
              : "unknown",
      });
      // Russia's file may be replaced while it is read: a 404 there never closes its jobs.
      const status = source === "trudvsem" ? "failed" : failureStatus(error);
      for (const board of boards) await sink.failed(source, board, status, Date.now());
    }
  }
}

export async function refreshVisaIfDue(db: Db, deadline: number): Promise<number> {
  const checkedAt = await visaCheckedAt(db);
  if (checkedAt !== null && Date.now() - checkedAt < VISA_REFRESH_AFTER_MS) return -1;
  if (Date.now() >= deadline) return -1;
  try {
    return (await refreshVisaRegisters(db, Date.now())).companies;
  } catch (error) {
    log.warn("jobs.visa_registers_failed", {}, error);
    return -1;
  }
}

export async function runJobsIngest(
  { now, deadline }: CronContext,
  options: IngestOptions = {},
): Promise<CronOutcome> {
  const db = options.db ?? (await getDb());
  const worldwide = STORE_LIMITS.worldwide;
  const seeds = options.seeds ?? (worldwide ? [...BOARD_SEEDS, ...WORLDWIDE_SEEDS] : BOARD_SEEDS);
  const shardPace = options.workdayShardPace ?? worldwide;
  const pace = options.spacing
    ? pacer(options.spacing, 0, shardPace)
    : pacer(HOST_SPACING_MS, 1_000, shardPace);
  const collect = options.collect;
  const sink = collect?.sink ?? databaseSink(db);
  const run = newRunState(worldwide, options.workdayAll);
  const fileSeeds =
    worldwide && !options.seeds
      ? [...STAPPLY_SEEDS, ...seeds.filter((seed) => WHOLE_FILES.has(seed.ats))]
      : [];
  const fromFile = stapplyReads(
    fileSeeds,
    async (ats) => {
      const tokens = fileSeeds.filter((seed) => seed.ats === ats).map((seed) => seed.token);
      const [row] = await db
        .select({ jobs: sql<number>`coalesce(sum(${jobBoards.openJobs}), 0)::int` })
        .from(jobBoards)
        .where(and(eq(jobBoards.source, ats), inArray(jobBoards.token, tokens)));
      return row?.jobs ?? 0;
    },
    now,
  );
  // Workday shards, and other systems' hosts, that answered with a challenge or a 429: done for this run. Workable
  // takes about 500 reads, then refuses every one for a while (2026-12-20); counted as failures, those refusals closed
  // the jobs of 1,244 boards.
  const stoppedShards = new Set<string>();
  const totals: Totals = {
    added: 0,
    updated: 0,
    seen: 0,
    duplicates: 0,
    closed: 0,
    skipped: 0,
    boards: 0,
    boardsFailed: 0,
    boardsTimedOut: 0,
    boardsPartial: 0,
    feeds: 0,
    feedsFailed: 0,
  };
  const failed: string[] = [];

  // First, so slow register downloads only shorten the board reads and the closing rebuild has the new facts.
  const say = options.progress ?? (() => {});
  const visa = options.visa === false || collect ? -1 : await refreshVisaIfDue(db, deadline);
  say(`visa registers: ${visa < 0 ? "not due" : `${visa} companies`}`);
  const synced = await syncBoards(db, seeds);
  totals.closed += synced.dropped;
  // A collector saves nothing here: the merge job keys and measures once, over every collector's reads.
  const dedupe = collect ? undefined : await openDedupeKeys(db);
  say(`boards synced, ${dedupe?.size ?? 0} open jobs keyed`);
  // Measured once a run: how many jobs may be added before the cap or the database size limit (store.ts).
  const room = collect ? undefined : await jobRoom(db);
  if (room) say(`room for ${room.left} more jobs (cap ${room.cap})`);
  const company = new Map(seeds.map((seed) => [`${seed.ats}:${seed.token}`, seed.company]));
  const place = new Map(seeds.map((seed) => [`${seed.ats}:${seed.token}`, seed.place]));
  const quiet = worldwide ? await quietBoards(db, now) : new Set<number>();
  const dueAfter = (board: { id: number; source: string; token: string }) => {
    if (quiet.has(board.id)) return INGEST_LIMITS.quietRefreshAfterMs;
    if (worldwide && board.source === "workday")
      return onItsDay(board.token, now)
        ? INGEST_LIMITS.refreshAfterMs
        : INGEST_LIMITS.workdayOffDayAfterMs;
    return refreshAfter(board.source as BoardSource);
  };
  const queue = (
    await db
      .select({
        id: jobBoards.id,
        source: jobBoards.source,
        token: jobBoards.token,
        lastFetchedAt: jobBoards.lastFetchedAt,
        lastStatus: jobBoards.lastStatus,
        openJobs: jobBoards.openJobs,
      })
      .from(jobBoards)
      .where(inArray(jobBoards.source, [...BOARD_SOURCES]))
      .orderBy(sql`${jobBoards.lastFetchedAt} asc nulls first`, asc(jobBoards.token))
  )
    .filter(
      (board) =>
        (!collect || collect.only(board.source, board.token)) &&
        (board.lastFetchedAt === null ||
          options.everyBoard ||
          (options.workdayAll && board.source === "workday") ||
          now - board.lastFetchedAt >= dueAfter(board)),
    )
    .slice(0, options.maxBoards ?? Number.POSITIVE_INFINITY);
  const dueWorkday = queue.flatMap(({ source, token }) =>
    source === "workday" ? [workdayBoard(token)] : [],
  );
  // Only with the CI job database: elsewhere a site keeps 100 jobs, and their posts are read from it. Read beside the
  // sites' lists; the first site with a job to look up waits for it.
  let closePosts = () => {};
  if (worldwide && !options.seeds && dueWorkday.length > 0) {
    const reading = readWorkdayPosts(dueWorkday, now).then((posts) => {
      say(`Workday posts from the file: ${posts?.size ?? 0}`);
      return posts;
    });
    run.workdayPosts = () => reading;
    closePosts = () => void reading.then((posts) => posts?.close());
  }
  say(`${queue.length} boards due, ${quiet.size} quiet ones read every third day`);

  const feeds =
    options.feeds === false
      ? Promise.resolve()
      : readFeeds(
          db,
          sink,
          pace,
          now,
          deadline,
          options.himalayasPages ?? INGEST_LIMITS.himalayasPages,
          totals,
          failed,
          dedupe,
          room,
          collect?.only,
          worldwide,
        );

  let stopped = false;
  let workdayBusy = 0;
  const worker = async () => {
    for (;;) {
      if (Date.now() >= deadline) {
        stopped = true;
        return;
      }
      // A Workday read needs a minute for its list, so none starts that close to the deadline.
      const early = deadline - Date.now() >= WORKDAY_LIMITS.startBeforeMs;
      const alone = queue.every((board) => board.source === "workday");
      // Paced per shard, a Workday read waits on its shard, not on the other boards: any worker may take one.
      const workday = early && (alone || shardPace || workdayBusy < INGEST_LIMITS.workdayWorkers);
      const board = takeBoard(queue, pace, workday);
      if (!board) {
        if (queue.length > 0) stopped = true;
        return;
      }
      const source = board.source as BoardSource;
      const shard = source === "workday" ? shardOf(board.token) : null;
      // Workday answers for a shard of its sites, the other systems for their whole host.
      const answers = source === "workday" ? shard : boardHost(source, board.token);
      if (source === "workday") workdayBusy += 1;
      const started = Date.now();
      try {
        const refused = answers !== null && stoppedShards.has(answers);
        const asks =
          EMPLOYER_HOSTS.has(source) &&
          ((board.lastStatus ?? "failed") === "failed" ||
            fullReadDay(board.token, started, board.lastFetchedAt));
        if (
          asks &&
          !refused &&
          !(await hostAllows(boardUrl(source, board.token), pace, deadline, run))
        )
          throw new JobReadError("blocked", { detail: "robots" });
        const listed = asks && refused ? null : await fromFile(source, board.token, board.openJobs);
        // Left due: the next run reads it.
        if (!listed && refused) {
          stopped = true;
          continue;
        }
        const read: BoardRead = listed
          ? { raws: listed, partial: false }
          : await readBoard(
              db,
              source,
              board.token,
              company.get(`${source}:${board.token}`) ?? board.token,
              pace,
              deadline,
              run,
              board.lastFetchedAt,
            );
        const { raws, partial, incremental, shardStop } = read;
        const placed = withPlace(raws, place.get(`${source}:${board.token}`));
        add(
          totals,
          await sink.save({ source, board: board.token }, placed, Date.now(), {
            snapshot: true,
            incremental,
            dedupe,
            room,
          }),
        );
        if (shard && shardStop && !stoppedShards.has(shard)) {
          stoppedShards.add(shard);
          say(`::warning::Workday ${shard} answered with a challenge; stopped for this run`);
          log.warn("jobs.workday_shard_stopped", { shard, token: board.token });
        }
        totals.boards += 1;
        say(
          `${source}/${board.token}: ${raws.length} read${partial ? ", partial" : ""}, ${Date.now() - started} ms`,
        );
        if (partial) {
          totals.boardsPartial += 1;
          await sink.dueAgain(source, board.token, Date.now() - refreshAfter(source));
        }
      } catch (error) {
        // Cut off by the call's own deadline: not the board's fault, so the next call reads it.
        if (error instanceof JobReadError && error.reason === "timeout" && Date.now() >= deadline) {
          stopped = true;
          continue;
        }
        // A challenge or a 429 is the shard's or host's answer to us, not the board's fault: the board stays due.
        if (answers && isShardStop(error)) {
          if (!stoppedShards.has(answers)) {
            stoppedShards.add(answers);
            say(`::warning::${answers} answered with a challenge or a 429; stopped for this run`);
            log.warn("jobs.workday_shard_stopped", { shard: answers, token: board.token });
          }
          stopped = true;
          continue;
        }
        totals.boardsFailed += 1;
        if (error instanceof JobReadError && error.reason === "timeout") totals.boardsTimedOut += 1;
        const why =
          error instanceof JobReadError
            ? [error.reason, error.detail].filter(Boolean).join(" ")
            : error instanceof Error
              ? error.name
              : "unknown";
        say(`${source}/${board.token}: failed after ${Date.now() - started} ms (${why})`);
        if (!(error instanceof JobReadError || error instanceof FeedShapeError)) {
          log.error("jobs.board_failed", error, { source, token: board.token });
        }
        totals.closed += await sink.failed(source, board.token, failureStatus(error), Date.now());
      } finally {
        if (source === "workday") workdayBusy -= 1;
      }
    }
  };
  await Promise.all([
    feeds.then(() => say("feeds read")),
    ...Array.from({ length: options.workers ?? INGEST_LIMITS.workers }, worker),
  ]);
  closePosts();
  say(`boards read: ${totals.boards}, ${totals.added} added, ${totals.updated} updated`);
  if (stoppedShards.size > 0) say(`Stopped for this run: ${[...stoppedShards].join(", ")}`);
  if (collect) {
    return {
      stats: { ...totals, boardsLeft: queue.length, shardsStopped: stoppedShards.size },
      complete: !stopped && totals.boardsPartial === 0,
      failed,
    };
  }

  if (totals.skipped > 0) say(`${totals.skipped} new jobs left out: no room`);
  const tidy = await tidyJobs(db, Date.now(), room?.cap);
  say(
    `tidied: ${tidy.expired} expired, ${tidy.aged} aged, ${tidy.trimmed} trimmed, ${tidy.history} history keys dropped`,
  );
  // A call that added, changed and closed nothing leaves the weights, the index and cached Matches pages as they are.
  const changed =
    visa > 0 ||
    synced.changed > 0 ||
    totals.added + totals.updated + totals.closed > 0 ||
    tidy.expired + tidy.aged + tidy.trimmed > 0 ||
    (await readStoredCounts(db)) === null;
  const skills = changed ? await refreshSkillWeights(db, Date.now()) : -1;
  say("skill weights refreshed");
  // Last, so the match index, stored counts and every cached match list name this run.
  const indexed =
    changed && options.rebuild !== false
      ? await rebuildMatchIndex(db, Date.now(), {
          finishMs: options.finishMs ?? INGEST_LIMITS.finishMs,
        })
      : await noteBoardsRead(db);
  return {
    stats: {
      ...totals,
      ...tidy,
      skills,
      visa,
      indexed: indexed ?? -1,
      indexSkipped: changed && options.rebuild !== false ? 0 : 1,
      boardsLeft: queue.length,
      ...(await jobsFileStats(db)),
    },
    // A board with posts left to read is due again, so the next call carries on with it.
    complete: !stopped && totals.boardsPartial === 0,
    failed,
  };
}
