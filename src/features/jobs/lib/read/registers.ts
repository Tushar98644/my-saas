import { gunzipSync } from "node:zlib";
import JSZip from "jszip";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { parseJobtech } from "./parsers/jobtech";
import { MPSV_DUMP_URL, parseMpsv } from "./parsers/mpsv";
import { nhsJobsUrl, parseNhsJobs } from "./parsers/nhs-jobs";
import { FeedShapeError, type RawJob } from "./parsers/shared";
import { parseSeasonalJobs, SEASONAL_KINDS, seasonalUrl } from "./parsers/seasonal-jobs";
import {
  parseTaiwanJobs,
  TAIWAN_CATEGORIES,
  TAIWAN_DISTRICTS,
  TAIWAN_PAGE,
  taiwanJobsUrl,
} from "./parsers/taiwan-jobs";
import { parseTeachingVacancies, teachingVacanciesUrl } from "./parsers/teaching-vacancies";
import { robotsAllows } from "./robots";
import type { RegisterSource } from "../types";

// The public job registers (REGISTER_SOURCES): each read gives the whole current list, saved as one board's snapshot,
// so an ad the register drops closes as a board's job does (docs/job-sources.md, "Worldwide round").

export type RegisterFetch = {
  json: (url: URL) => Promise<unknown>;
  text: (url: URL) => Promise<string>;
  bytes: (url: URL, maxBytes: number) => Promise<Buffer>;
};

export const REGISTER_LIMITS = {
  // JobSearch answers at most offset 2,000 + 100 a query, so a window holding more is split in two.
  jobtechPage: 100,
  jobtechMaxOffset: 2_000,
  // The oldest ad still open is well inside this.
  jobtechDays: 400,
  jobtechRequests: 1_500,
  mpsvMaxBytes: 64 * 1024 * 1024,
  seasonalMaxBytes: 96 * 1024 * 1024,
  // A day's file appears the next morning, US time.
  seasonalDaysBack: 4,
  teachingPages: 400,
  // About 130 pages of 100.
  nhsPages: 400,
  // Taiwan's list keeps ads for years; one not updated for this long is hidden here anyway, so it isn't stored.
  taiwanDays: 90,
  // One failed answer of hundreds must not lose the whole register.
  tries: 3,
  retryMs: 5_000,
} as const;

const JOBSEARCH = "https://jobsearch.api.jobtechdev.se/search";

export function jobtechUrl(after: number, before: number, offset: number): URL {
  const url = new URL(JOBSEARCH);
  const iso = (at: number) => new Date(at).toISOString().slice(0, 19);
  url.search = new URLSearchParams({
    "published-after": iso(after),
    "published-before": iso(before),
    limit: String(REGISTER_LIMITS.jobtechPage),
    offset: String(offset),
    sort: "pubdate-asc",
  }).toString();
  return url;
}

const totalOf = (data: unknown): number => {
  const total = (data as { total?: { value?: unknown } } | null)?.total?.value;
  return typeof total === "number" ? total : 0;
};

// Every open ad, by publication windows small enough for the API's offset limit. No key; "Ads are licensed under CC0".
export async function readJobtech(
  get: RegisterFetch,
  now: number,
  deadline: number,
): Promise<RawJob[]> {
  const out = new Map<string, RawJob>();
  let requests = 0;
  const ask = async (url: URL) => {
    if (++requests > REGISTER_LIMITS.jobtechRequests || Date.now() >= deadline)
      throw new JobReadError("timeout", { detail: "jobtech_budget" });
    return get.json(url);
  };
  const windows: [number, number][] = [[now - REGISTER_LIMITS.jobtechDays * 86_400_000, now]];
  while (windows.length > 0) {
    const [after, before] = windows.pop()!;
    const first = await ask(jobtechUrl(after, before, 0));
    const total = totalOf(first);
    if (total > REGISTER_LIMITS.jobtechMaxOffset + REGISTER_LIMITS.jobtechPage) {
      const middle = Math.floor((after + before) / 2);
      // A second can't be split further; take what the API gives for it.
      if (before - after > 1_000) {
        windows.push([after, middle], [middle, before]);
        continue;
      }
    }
    for (const raw of parseJobtech(first)) out.set(raw.externalId, raw);
    for (
      let offset = REGISTER_LIMITS.jobtechPage;
      offset < total && offset <= REGISTER_LIMITS.jobtechMaxOffset;
      offset += REGISTER_LIMITS.jobtechPage
    ) {
      for (const raw of parseJobtech(await ask(jobtechUrl(after, before, offset))))
        out.set(raw.externalId, raw);
    }
  }
  return [...out.values()];
}

// The nightly dump, after its host's robots.txt. One request a day, about 18 MB.
export async function readMpsv(get: RegisterFetch): Promise<RawJob[]> {
  const url = new URL(MPSV_DUMP_URL);
  let robots = "";
  try {
    robots = await get.text(new URL("/robots.txt", url));
  } catch (error) {
    if (!(error instanceof JobReadError && error.reason === "not_found")) throw error;
  }
  if (robots && !robotsAllows(robots, USER_AGENT.split("/")[0]!, url.pathname))
    throw new JobReadError("blocked", { detail: "robots" });
  const body = await get.bytes(url, REGISTER_LIMITS.mpsvMaxBytes);
  const json = body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body;
  return parseMpsv(JSON.parse(json.toString("utf8")) as unknown);
}

const DAY_MS = 86_400_000;

// Asked again when an answer fails, except a refusal, which is final.
async function again<T>(ask: () => Promise<T>, deadline: number, waitMs: number): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    if (Date.now() >= deadline) throw new JobReadError("timeout", { detail: "register_budget" });
    try {
      return await ask();
    } catch (error) {
      const final =
        error instanceof JobReadError &&
        (error.reason === "blocked" || error.reason === "not_found");
      if (final || attempt >= REGISTER_LIMITS.tries) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs * attempt));
    }
  }
}

// About 80 pages of 100.
export async function readTeachingVacancies(
  get: RegisterFetch,
  deadline: number,
  waitMs: number = REGISTER_LIMITS.retryMs,
): Promise<RawJob[]> {
  const out = new Map<string, RawJob>();
  for (let page = 1, pages = 1; page <= pages; page++) {
    const read = parseTeachingVacancies(
      await again(() => get.json(teachingVacanciesUrl(page)), deadline, waitMs),
    );
    pages = Math.min(read.pages, REGISTER_LIMITS.teachingPages);
    for (const raw of read.jobs) out.set(raw.externalId, raw);
  }
  if (out.size === 0) throw new FeedShapeError("teachingvacancies");
  return [...out.values()];
}

// Oldest first, so an advert published during the read lands on a later page.
export async function readNhsJobs(
  get: RegisterFetch,
  deadline: number,
  waitMs: number = REGISTER_LIMITS.retryMs,
): Promise<RawJob[]> {
  const out = new Map<string, RawJob>();
  for (let page = 1, pages = 1; page <= pages; page++) {
    const read = parseNhsJobs(await again(() => get.text(nhsJobsUrl(page)), deadline, waitMs));
    pages = Math.min(read.pages, REGISTER_LIMITS.nhsPages);
    for (const raw of read.jobs) out.set(raw.externalId, raw);
  }
  if (out.size === 0) throw new FeedShapeError("nhsjobs");
  return [...out.values()];
}

// The newest day's file of each kind: each holds every open job, so one request a kind.
export async function readSeasonalJobs(
  get: RegisterFetch,
  now: number,
  deadline: number,
  waitMs: number = REGISTER_LIMITS.retryMs,
): Promise<RawJob[]> {
  const out: RawJob[] = [];
  for (const kind of SEASONAL_KINDS) {
    let file: Buffer | null = null;
    for (let back = 0; !file && back <= REGISTER_LIMITS.seasonalDaysBack; back++) {
      const url = seasonalUrl(kind, new Date(now - back * DAY_MS).toISOString().slice(0, 10));
      try {
        file = await again(
          () => get.bytes(url, REGISTER_LIMITS.seasonalMaxBytes),
          deadline,
          waitMs,
        );
      } catch (error) {
        if (!(error instanceof JobReadError && error.reason === "not_found")) throw error;
      }
    }
    if (!file) throw new JobReadError("not_found", { detail: `seasonal_${kind}` });
    const entry = Object.values((await JSZip.loadAsync(file)).files).find((item) => !item.dir);
    if (!entry) throw new FeedShapeError("seasonaljobs");
    out.push(...parseSeasonalJobs(kind, JSON.parse(await entry.async("string")) as unknown));
  }
  return out;
}

// District by district; a district at the answer's limit is asked again by job category.
export async function readTaiwanJobs(
  get: RegisterFetch,
  now: number,
  deadline: number,
  waitMs: number = REGISTER_LIMITS.retryMs,
  districts: readonly string[] = TAIWAN_DISTRICTS,
): Promise<RawJob[]> {
  const out = new Map<string, RawJob>();
  const oldest = now - REGISTER_LIMITS.taiwanDays * DAY_MS;
  const read = async (district: string, category = "") => {
    const answer = parseTaiwanJobs(
      await again(() => get.text(taiwanJobsUrl(district, category)), deadline, waitMs),
    );
    for (const raw of answer.jobs)
      if ((raw.postedAt ?? now) >= oldest && (raw.validThrough ?? now) >= now)
        out.set(raw.externalId, raw);
    return answer.rows;
  };
  for (const district of districts)
    if ((await read(district)) >= TAIWAN_PAGE)
      for (const category of TAIWAN_CATEGORIES) await read(district, category);
  if (out.size === 0) throw new FeedShapeError("taiwanjobs");
  return [...out.values()];
}

// One register's whole current list.
export function readRegister(
  source: RegisterSource,
  get: RegisterFetch,
  now: number,
  deadline: number,
): Promise<RawJob[]> {
  switch (source) {
    case "jobtech":
      return readJobtech(get, now, deadline);
    case "mpsv":
      return readMpsv(get);
    case "teachingvacancies":
      return readTeachingVacancies(get, deadline);
    case "seasonaljobs":
      return readSeasonalJobs(get, now, deadline);
    case "taiwanjobs":
      return readTaiwanJobs(get, now, deadline);
    case "nhsjobs":
      return readNhsJobs(get, deadline);
  }
}
