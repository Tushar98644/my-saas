import { gunzipSync } from "node:zlib";
import JSZip from "jszip";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { GOOGLE_FEED_URL, parseGoogleCareers } from "./parsers/google-careers";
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
import {
  parseTrudvsemVacancy,
  TRUDVSEM_LIST,
  trudvsemFile,
  trudvsemRegion,
} from "./parsers/trudvsem";
import type { RegisterSource } from "../types";

// The public job registers (REGISTER_SOURCES): each read gives the whole current list, saved as one board's snapshot,
// so an ad the register drops closes as a board's job does (docs/job-sources.md, "Worldwide round").

export type RegisterFetch = {
  json: (url: URL) => Promise<unknown>;
  // xml: what the feed is served as; a host may refuse a request that doesn't accept it (NHS Jobs answers 403).
  text: (url: URL, kind: "text" | "xml") => Promise<string>;
  bytes: (url: URL, maxBytes: number) => Promise<Buffer>;
  // A file's bytes from `from` on as they arrive (below 0: its last ones), and its whole size.
  range: (url: URL, from: number) => Promise<{ size: number; body: AsyncIterable<Uint8Array> }>;
};

export const REGISTER_LIMITS = {
  // JobSearch answers at most offset 2,000 + 100 a query, so a window holding more is split in two.
  jobtechPage: 100,
  jobtechMaxOffset: 2_000,
  // The oldest ad still open is well inside this.
  jobtechDays: 400,
  jobtechRequests: 1_500,
  // 181 MB of JSON for 39,000 jobs (2026-12-22): the server packs its .gz again and fetch unpacks both. Read whole, it
  // takes about 1 GB of memory.
  mpsvMaxBytes: 512 * 1024 * 1024,
  seasonalMaxBytes: 96 * 1024 * 1024,
  // A day's file appears the next morning, US time.
  seasonalDaysBack: 4,
  teachingPages: 400,
  // About 130 pages of 100.
  nhsPages: 400,
  // Taiwan's list keeps ads for years; one not updated for this long is hidden here anyway, so it isn't stored.
  taiwanDays: 90,
  trudvsemDays: 90,
  // About 2.9 GB at 1.5 MB/s a connection: some 8 minutes.
  trudvsemParts: 4,
  // Each part carries on from its last whole record.
  trudvsemTries: 6,
  trudvsemListBytes: 4 * 1024 * 1024,
  // The largest of 1,576 records was 28 KB: far more without a closing tag is another file.
  trudvsemRecordBytes: 4 * 1024 * 1024,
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
    robots = await get.text(new URL("/robots.txt", url), "text");
  } catch (error) {
    if (!(error instanceof JobReadError && error.reason === "not_found")) throw error;
  }
  if (robots && !robotsAllows(robots, USER_AGENT.split("/")[0]!, url.pathname))
    throw new JobReadError("blocked", { detail: "robots" });
  const body = await get.bytes(url, REGISTER_LIMITS.mpsvMaxBytes);
  const json = body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body;
  return parseMpsv(JSON.parse(json.toString("utf8")) as unknown);
}

// Every open job in one file, after its host's robots.txt.
export async function readGoogleCareers(get: RegisterFetch): Promise<RawJob[]> {
  const robots = await get.text(new URL("/robots.txt", GOOGLE_FEED_URL), "text");
  if (!robotsAllows(robots, USER_AGENT.split("/")[0]!, GOOGLE_FEED_URL.pathname))
    throw new JobReadError("blocked", { detail: "robots" });
  const jobs = parseGoogleCareers(await get.text(GOOGLE_FEED_URL, "xml"));
  // An empty file is a fault there, not the end of every job.
  if (jobs.length === 0) throw new FeedShapeError("google");
  return jobs;
}

const DAY_MS = 86_400_000;

// Asked again when an answer fails, except a refusal, which is final.
async function again<T>(
  ask: () => Promise<T>,
  deadline: number,
  waitMs: number,
  tries: number = REGISTER_LIMITS.tries,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    if (Date.now() >= deadline) throw new JobReadError("timeout", { detail: "register_budget" });
    try {
      return await ask();
    } catch (error) {
      const final =
        error instanceof JobReadError &&
        (error.reason === "blocked" || error.reason === "not_found");
      if (final || attempt >= tries) throw error;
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
    const read = parseNhsJobs(
      await again(() => get.text(nhsJobsUrl(page), "xml"), deadline, waitMs),
    );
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
      await again(() => get.text(taiwanJobsUrl(district, category), "xml"), deadline, waitMs),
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

const OPEN = Buffer.from("<vacancy ");
const CLOSE = Buffer.from("</vacancy>");

// The jobs of each region. One file, read in parts side by side as bytes; a record belongs to the part its opening tag
// starts in. Whatever can't be read to its end throws: a short list would close every job missing from it.
export async function readTrudvsem(
  get: RegisterFetch,
  now: number,
  deadline: number,
  waitMs: number = REGISTER_LIMITS.retryMs,
  parts: number = REGISTER_LIMITS.trudvsemParts,
): Promise<Map<string, RawJob[]>> {
  const list = await again(
    () => get.bytes(new URL(TRUDVSEM_LIST), REGISTER_LIMITS.trudvsemListBytes),
    deadline,
    waitMs,
  );
  const url = trudvsemFile(list.toString("utf8"));
  if (!url) throw new FeedShapeError("trudvsem");
  const size = await again(
    async () => {
      const end = await get.range(url, -64);
      let text = "";
      for await (const chunk of end.body) text += Buffer.from(chunk).toString("latin1");
      if (!text.includes("</vacancies>"))
        throw new JobReadError("unreachable", { detail: "trudvsem_unfinished" });
      return end.size;
    },
    deadline,
    waitMs,
  );

  const out = new Map<string, RawJob[]>();
  const oldest = now - REGISTER_LIMITS.trudvsemDays * DAY_MS;
  const keep = (record: string) => {
    const raw = parseTrudvsemVacancy(record);
    // Copied: a field cut out of the record would hold all of its text in memory, for 460,000 jobs.
    if (!raw || (raw.postedAt ?? now) < oldest) return;
    const region = trudvsemRegion(record);
    const jobs = out.get(region) ?? [];
    out.set(region, jobs);
    jobs.push(JSON.parse(JSON.stringify(raw)) as RawJob);
  };
  let failed = false;
  const readPart = (from: number, to: number) => {
    // Everything before it is read, so a new connection starts here.
    let at = from;
    const read = async () => {
      // Another part gave up, and the whole read with it.
      if (failed) return;
      const file = await get.range(url, at);
      if (file.size !== size) throw new JobReadError("unreachable", { detail: "trudvsem_changed" });
      let held = Buffer.alloc(0);
      for await (const chunk of file.body) {
        if (failed) return;
        if (Date.now() >= deadline)
          throw new JobReadError("timeout", { detail: "register_budget" });
        held = Buffer.concat([held, chunk]);
        let done = 0;
        for (;;) {
          const open = held.indexOf(OPEN, done);
          // The chunk may end inside a tag.
          done = open === -1 ? Math.max(done, held.length - OPEN.length + 1) : open;
          if (at + done >= to) return;
          const close = open === -1 ? -1 : held.indexOf(CLOSE, open);
          if (close === -1) break;
          done = close + CLOSE.length;
          keep(held.toString("utf8", open, done));
        }
        at += done;
        held = held.subarray(done);
        if (held.length > REGISTER_LIMITS.trudvsemRecordBytes) throw new FeedShapeError("trudvsem");
      }
      if (at + held.length < size)
        throw new JobReadError("unreachable", { detail: "trudvsem_short" });
    };
    return again(read, deadline, waitMs, REGISTER_LIMITS.trudvsemTries).catch((error) => {
      failed = true;
      throw error;
    });
  };
  const step = Math.ceil(size / parts);
  await Promise.all(
    Array.from({ length: parts }, (_, i) => readPart(i * step, Math.min(size, (i + 1) * step))),
  );
  if (out.size === 0) throw new FeedShapeError("trudvsem");
  return out;
}

// One register's whole current list.
export function readRegister(
  source: Exclude<RegisterSource, "trudvsem">,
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
    case "google":
      return readGoogleCareers(get);
  }
}
