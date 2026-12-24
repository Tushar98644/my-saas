import type { Db } from "@/db/client";
import { boardPage, type BoardResponse } from "@/features/board/lib/board";
import {
  boardCompanies,
  boardCompany,
  companyIndexFor,
  type CompanyDetail,
} from "@/features/board/lib/companies";
import { keepEveryRow } from "@/features/board/lib/board-file";
import { boardData } from "@/features/board/lib/data";
import {
  companyJobsFile,
  hasMemberPages,
  MEMBER_PAGES,
  MEMBER_PAGES_TO,
  type CompanyJobs,
  type MemberPages,
} from "@/features/board/lib/member-pages";
import { GROUP_NAMES, kindsIn } from "@/features/board/lib/kinds";
import { citiesAround } from "@/features/board/lib/near";
import { boardPlaces, cityOfSlug, type PlaceCity } from "@/features/board/lib/places";
import {
  COMPANY_SIZES,
  parseBoardQuery,
  parseCompaniesQuery,
  parsePlacesQuery,
  parseSalariesQuery,
} from "@/features/board/lib/query";
import {
  cityJobs,
  companyFile,
  companyJobs,
  companyShard,
  maybeReady,
  NEWEST_ANSWERS,
  ofRun,
  readyFile,
  readyKey,
  READY_SIZES,
  SUGGEST_FILE,
  type NewestAnswers,
  type ReadyAnswers,
  type ReadyCities,
  type ReadyCompanies,
  type ReadyName,
} from "@/features/board/lib/ready";
import { salariesPage } from "@/features/board/lib/salaries";
import { placeLabel, preparedFor } from "@/features/board/lib/search";
import { countNames, suggestFileOf, type NameCounts } from "@/features/board/lib/suggest";
import type { SuggestFile } from "@/features/board/lib/suggest-match";
import { decodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { LIST_COUNTRIES } from "@/features/jobs/lib/lists/countries";
import { listOf } from "@/features/jobs/lib/lists/lists";
import { KIND_SUBJECTS, REMOTE_PREFIX, ROLE_SUBJECTS } from "@/features/jobs/lib/lists/subjects";
import { brotliAside, jsonFile } from "./format";
import { LISTS_MANIFEST } from "./job-lists";
import { jobRun, privateObject } from "./read";
import type { FileSink } from "./sink";

// Writes the ready answers (src/features/board/lib/ready.ts, docs/job-files.md "Ready answers") for the newest job files: the
// board, companies, map and salaries with no choice and with each single one, the pairs people pick most, the most
// searched names and places, every company's own page, and the names the search boxes offer. Each is what the API
// answers to the same question. Read from the job files only (JOBS_FROM_FILES=1), never from a database.

// A run's answers never change, but a second writing of the same run may follow a fix to them.
// no-transform: the CDN else packs them again its own way, a fifth larger.
const CACHE = "public, max-age=3600, s-maxage=86400, no-transform";
// Every visitor asks which run is the newest: as long as a browser goes by the answer (RUN_KEPT_MS in ask.ts), so that each
// of Cloudflare's places reads the bucket 288 times a day at most.
const NEWEST_CACHE = "public, max-age=300";
const ROLES = 250;
const PLACES = 200;
const TOP_COUNTRIES = 12;
// Questions answered at once: most of an answer is waiting for its jobs' files.
const AT_ONCE = 16;
const QUALITY = 9;

export type ReadyStats = { answers: number; companies: number; bytes: number };

// In files mode nothing here reads a database; a read that tries fails loudly instead of answering from nowhere.
const noDb = new Proxy({} as Db, {
  get() {
    throw new Error("ready answers read the job files only");
  },
});

const ANSWER: Record<ReadyName, (params: URLSearchParams, now: number) => Promise<unknown>> = {
  board: (params, now) => ask(parseBoardQuery(params), (query) => boardPage(noDb, query, now)),
  companies: (params, now) =>
    ask(parseCompaniesQuery(params), (query) => boardCompanies(noDb, query, now)),
  places: (params, now) => ask(parsePlacesQuery(params), (query) => boardPlaces(noDb, query, now)),
  salaries: (params, now) =>
    ask(parseSalariesQuery(params), (query) => salariesPage(noDb, query, now)),
};

function ask<Q, A = unknown>(
  parsed: { ok: true; query: Q } | { ok: false; message: string },
  answer: (query: Q) => Promise<A>,
): Promise<A> {
  if (!parsed.ok) throw new Error(`ready answers: ${parsed.message}`);
  return answer(parsed.query);
}

const params = (...parts: string[]) => {
  const out = new URLSearchParams(parts.filter(Boolean).join("&"));
  out.sort();
  return out.toString();
};
const times = <A, B>(first: readonly A[], second: readonly B[], join: (a: A, b: B) => string) =>
  first.flatMap((a) => second.map((b) => join(a, b)));

// The questions, from what the board itself offers: its filters with jobs behind them, and the search boxes' names.
export function commonQuestions(
  facets: Awaited<ReturnType<typeof boardPage>>["facets"],
  names: SuggestFile,
  // The filters of each job list page (/jobs/<role>/<place>), whose every link opens the board on them.
  pages: readonly Filters[] = [],
): Record<ReadyName, string[]> {
  const on = (of: string, counts: Record<string, number | undefined>) =>
    Object.keys(counts)
      .filter((value) => (counts[value] ?? 0) > 0)
      .map((value) => `${of}=${value}`);
  const role = [
    ...on("role", facets.role),
    // The filter's groups; a group of one kind is asked by that kind.
    ...GROUP_NAMES.filter(
      (group) => kindsIn(group).length > 1 && kindsIn(group).some((kind) => facets.role?.[kind]),
    ).map((group) => `role=${group}`),
  ];
  const level = on("level", facets.level);
  // The companies and salaries pages have no "not stated".
  const stated = level.filter((asked) => asked !== "level=unstated");
  const workplace = on("workplace", facets.workplace);
  const type = on("type", facets.type);
  const region = on("region", facets.region);
  const posted = ["posted=24h", "posted=7d", "posted=30d"];
  const country = facets.country.filter(({ n }) => n > 0).map(({ code }) => `country=${code}`);
  const flags = ["pay=1", "visa=1", "startup=1"];
  const single = [
    ...posted,
    ...role,
    ...level,
    ...workplace,
    ...type,
    ...region,
    ...country,
    ...flags,
  ];
  const most = (packed: SuggestFile["what"], keep: (kind: string) => boolean, count: number) =>
    packed
      .filter(([kind]) => keep(kind))
      .sort((a, b) => b[4] - a[4])
      .slice(0, count)
      .map(([, label]) => label.toLowerCase());
  const roles = most(names.what, (kind) => kind === "role", ROLES);
  const places = most(names.where, () => true, PLACES);
  const q = roles.map((name) => new URLSearchParams({ q: name }).toString());
  const where = places.map((name) => new URLSearchParams({ where: name }).toString());
  const rest = [...posted, ...level, ...workplace, ...type, ...flags];
  const join = (a: string, b: string) => params(a, b);
  const lists: Record<ReadyName, string[]> = {
    board: [
      "",
      "sort=pay",
      ...single,
      ...times([...single, ...q, ...where], ["sort=pay"], join),
      ...q,
      ...where,
      ...times(role, [...rest, ...country.slice(0, TOP_COUNTRIES)], join),
      ...times(country.slice(0, TOP_COUNTRIES), [...posted, ...level, ...workplace], join),
      ...pages.map((filters) => new URLSearchParams(filters).toString()),
    ],
    companies: [
      "",
      "sort=name",
      "sort=new",
      "sort=pay",
      ...["posted=7d", ...role, ...stated, ...workplace, ...type, ...country, ...flags],
      ...COMPANY_SIZES.map((size) => `size=${size}`),
    ],
    places: ["", ...single],
    salaries: ["", ...q, ...where.slice(0, 60), ...stated],
  };
  // Only what the browser would look for, each once, in the API's own spelling.
  for (const name of Object.keys(lists) as ReadyName[])
    lists[name] = [...new Set(lists[name].map((asked) => params(asked)))].filter((asked) =>
      maybeReady(name, asked),
    );
  return lists;
}

// One of several processes that write one run's answers, each its share: every `of`th file and name from `at`.
export type AnswersPart = {
  at: number;
  of: number;
  // Every process's counts of the names, once each has worked out its own.
  exchange: (mine: NameCounts) => Promise<readonly NameCounts[]>;
  // The first process only: settles once the others have written their files.
  others: () => Promise<void>;
};
const ALONE: AnswersPart = {
  at: 0,
  of: 1,
  exchange: async (mine) => [mine],
  others: async () => {},
};

export async function exportReadyAnswers(
  sink: FileSink,
  {
    now = Date.now(),
    held,
    log = () => {},
    part = ALONE,
  }: {
    now?: number;
    held?: number;
    log?: (line: string) => void;
    part?: AnswersPart;
  } = {},
): Promise<ReadyStats> {
  keepEveryRow();
  const { version } = await jobRun();
  const data = await boardData(noDb);
  const prep = preparedFor(data, now);
  const base = await boardPage(noDb, { ...plainBoard(), page: 1 }, now);
  if (base.total === 0) throw new Error("ready answers: the job files hold no jobs.");
  let since = performance.now();
  const done = (what: string) => {
    log(`${what} in ${((performance.now() - since) / 1000).toFixed(1)}s`);
    since = performance.now();
  };
  const counts = await part.exchange(await countNames(data, prep, now, held, part));
  const names = suggestFileOf(data, prep, counts, held);
  done("names");
  const lists = await listPages();
  const questions = commonQuestions(base.facets, names, lists);
  log(`${questions.board.length} board questions, ${lists.length} job lists among them`);

  const stats: ReadyStats = { answers: 0, companies: 0, bytes: 0 };
  let waiting: Promise<void>[] = [];
  // Brotli'd here once, not by the CDN for every reader: a sixth of the space and of the upload. Every browser takes
  // it, and only browsers read these.
  const send = async (file: string, text: string) => {
    const bytes = await brotliAside(text, QUALITY, true);
    stats.bytes += bytes.length;
    await sink.put("public", ofRun(version, file), bytes, {
      type: "application/json",
      cache: CACHE,
      encoding: "br",
    });
  };
  const put = async (file: string, value: unknown) => {
    waiting.push(send(file, JSON.stringify(value)));
    // The sink uploads 32 at once; a longer queue would only hold their bytes in memory.
    if (waiting.length >= 32) {
      const batch = waiting;
      waiting = [];
      await Promise.all(batch);
    }
  };

  // Every file with what goes in it, in one order for every process; each writes its own share.
  type Task = {
    file: string;
    name: ReadyName;
    asked: string[];
    companies: string[];
    cities: PlaceCity[];
  };
  const tasks = new Map<string, Task>();
  const taskOf = (file: string, name: ReadyName) => {
    const task = tasks.get(file) ?? { file, name, asked: [], companies: [], cities: [] };
    tasks.set(file, task);
    return task;
  };
  const want = (name: ReadyName, asked: string) => {
    const task = taskOf(readyFile(name, asked), name);
    task.asked.push(asked);
    return task;
  };
  for (const name of Object.keys(questions) as ReadyName[])
    for (const asked of questions[name]) want(name, asked);
  const index = companyIndexFor(prep, now);
  for (const [at, slug] of prep.slugs.entries())
    if (index.jobs[at]! > 0)
      taskOf(companyFile(companyShard(slug)), "companies").companies.push(slug);
  const { cities } = (await ANSWER.places(new URLSearchParams(), now)) as { cities: PlaceCity[] };
  for (const city of cities) want("board", cityJobs(city.where)).cities.push(city);
  const answering = [...tasks.values()].filter((_, i) => i % part.of === part.at);
  // About 20 KB a file, before any is made; a company's has its jobs in one beside it.
  const files = answering.length + answering.filter((task) => task.companies.length).length + 4;
  await sink.begin(files * 20_000, files);
  if (part.at === 0) await put(SUGGEST_FILE, names);
  await eachAtOnce(answering, async ({ file, name, asked: list, companies, cities: here }) => {
    const made: ReadyAnswers<unknown> &
      Partial<ReadyCompanies<CompanyDetail> & ReadyCities<PlaceCity>> = {
      at: data.updatedAt,
      answers: {},
    };
    if (here.length)
      made.cities = Object.fromEntries(
        here.map((city) => [
          city.where.toLowerCase(),
          [city, ...citiesAround(cities, city).cities],
        ]),
      );
    for (const asked of list)
      made.answers[readyKey(name, asked)] = await ANSWER[name](new URLSearchParams(asked), now);
    // Anyone may download these files, so no job in them has its post's first lines: the page asks for them.
    if (name === "board")
      for (const { jobs } of Object.values(made.answers) as BoardResponse[])
        for (const job of jobs) delete job.first;
    if (companies.length) {
      made.companies = {};
      const jobs: CompanyJobs = { at: data.updatedAt, companies: {} };
      for (const slug of companies)
        jobs.companies[slug] = (await ANSWER.board(
          new URLSearchParams(companyJobs(slug)),
          now,
        )) as BoardResponse;
      const bytes = await brotliAside(JSON.stringify(jobs), QUALITY, true);
      stats.bytes += bytes.length;
      await sink.put("private", `v/${version}/${companyJobsFile(companies[0]!)}`, bytes);
    }
    for (const detail of await Promise.all(companies.map((one) => boardCompany(noDb, one, now))))
      if (detail) made.companies![detail.slug] = detail;
    stats.companies += Object.keys(made.companies ?? {}).length;
    stats.answers += list.length + companies.length;
    await put(file, made);
  });
  if (part.at === 0) {
    const { index, pages } = await memberPages(questions.board.filter(hasMemberPages), now);
    await sink.put("private", `v/${version}/${MEMBER_PAGES.pages}`, pages);
    await sink.put("private", `v/${version}/${MEMBER_PAGES.index}`, jsonFile(index));
    done(`${pages.length} bytes of members' pages`);
  }
  await Promise.all(waiting);
  done(`${stats.answers} answers and ${stats.companies} companies in ${answering.length} files`);

  // Last, so the browser never looks for an answer that isn't there yet.
  if (part.at === 0) {
    await part.others();
    const newest: NewestAnswers = { version, at: now, sizes: READY_SIZES };
    await sink.put("public", NEWEST_ANSWERS, Buffer.from(JSON.stringify(newest)), {
      type: "application/json",
      cache: NEWEST_CACHE,
    });
  }
  return stats;
}

// Pages 2 to 10 of these searches, in one file (src/features/board/lib/member-pages.ts).
export async function memberPages(searches: readonly string[], now: number) {
  const made = new Map<string, Buffer[]>();
  await eachAtOnce(searches, async (search) => {
    const pages: Buffer[] = [];
    for (let page = 2, last = MEMBER_PAGES_TO; page <= last; page++) {
      const params = new URLSearchParams(search);
      const answer = await ask(parseBoardQuery(params), (query) =>
        boardPage(noDb, { ...query, page }, now),
      );
      last = Math.min(last, answer.pages);
      if (page <= last) pages.push(await brotliAside(JSON.stringify(answer), QUALITY, true));
    }
    made.set(search, pages);
  });
  const index: MemberPages = { at: now, searches: {} };
  let end = 0;
  for (const [search, pages] of made)
    if (pages.length) index.searches[search] = [end, ...pages.map(({ length }) => (end += length))];
  return { index, pages: Buffer.concat([...made.values()].flat()) };
}

type Filters = Readonly<Record<string, string>>;

// The filters of the job list pages people can open, read from the lists' own manifest (scripts/jobs/job-lists.ts runs
// first): choosing the lists again would be 280 searches. None without the read key.
async function listPages(): Promise<Filters[]> {
  const bytes = await privateObject(LISTS_MANIFEST);
  if (!bytes) return [];
  const { pages } = decodeJson<{ pages: Record<string, string> }>(bytes);
  return Object.keys(pages)
    .filter((page) => pages[page] !== "moved")
    .map(filtersOf)
    .filter((filters) => filters !== null);
}

// The board's filters behind a list's address, as lists.ts listOf has them ("remote-registered-nurse/canada"); null for
// a role or place no list has any more.
export function filtersOf(page: string): Filters | null {
  const [what = "", where] = page.split("/");
  const named = (slug: string) =>
    [...KIND_SUBJECTS, ...ROLE_SUBJECTS].find((subject) => subject.slug === slug);
  const remote = !named(what) && what.startsWith(REMOTE_PREFIX);
  const subject = named(remote ? what.slice(REMOTE_PREFIX.length) : what);
  if (!subject) return null;
  const { params: filters } = listOf(subject, remote, null, 0);
  if (!where) return filters;
  const country = LIST_COUNTRIES.find(({ slug }) => slug === where);
  if (country) return { ...filters, country: country.code };
  const city = cityOfSlug(where);
  const label = city && placeLabel(city.id);
  return label ? { ...filters, where: label.toLowerCase() } : null;
}

async function eachAtOnce<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  const left = items.values();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const item of left) await run(item);
    }),
  );
}

function plainBoard() {
  const parsed = parseBoardQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.query;
}
