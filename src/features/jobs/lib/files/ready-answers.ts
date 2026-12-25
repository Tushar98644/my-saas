import { promisify } from "node:util";
import { gzip } from "node:zlib";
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
import { boardPlaces, type PlaceCity } from "@/features/board/lib/places";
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
  type PackedParts,
  type ReadyAnswers,
  type ReadyCities,
  type ReadyCompanies,
  type ReadyName,
} from "@/features/board/lib/ready";
import { salariesPage } from "@/features/board/lib/salaries";
import { preparedFor } from "@/features/board/lib/search";
import { countNames, suggestFileOf, type NameCounts } from "@/features/board/lib/suggest";
import type { SuggestFile } from "@/features/board/lib/suggest-match";
import { listAt } from "@/features/jobs/lib/lists/lists";
import { eachAtOnce } from "@/lib/r2/at-once";
import { brotliAside, jsonFile, jsonFileAside } from "./format";
import { LISTS_MANIFEST, openLists } from "./job-lists";
import { jobRun, privateObject } from "./read";
import type { FileSink } from "./sink";

// no-transform: the CDN else packs them again its own way, a fifth larger.
const CACHE = "public, max-age=3600, s-maxage=86400, no-transform";
// As long as a browser goes by it, so a Cloudflare place reads the bucket 288 times a day at most.
const NEWEST_CACHE = "public, max-age=300";
// A packed run's list: each writing of a run names its own, so it never changes.
const LIST_CACHE = "public, max-age=31536000, immutable, no-transform";
const gzipAside = promisify(gzip);
// The four kinds with many files have one each, the small ones share one, and their list.
const PACKED_KINDS = /^(board|company|city|salaries)\//;
const PACKED_FILES = 6;
const ROLES = 250;
const PLACES = 200;
const TOP_COUNTRIES = 12;
const QUALITY = 9;

export type ReadyStats = { answers: number; companies: number; bytes: number };

// In files mode nothing here reads a database: a read that tries fails loudly.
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

export function commonQuestions(
  facets: Awaited<ReturnType<typeof boardPage>>["facets"],
  names: SuggestFile,
  pages: readonly Filters[] = [],
): Record<ReadyName, string[]> {
  const on = (of: string, counts: Record<string, number | undefined>) =>
    Object.keys(counts)
      .filter((value) => (counts[value] ?? 0) > 0)
      .map((value) => `${of}=${value}`);
  const role = [
    ...on("role", facets.role),
    ...GROUP_NAMES.filter(
      (group) => kindsIn(group).length > 1 && kindsIn(group).some((kind) => facets.role?.[kind]),
    ).map((group) => `role=${group}`),
  ];
  const level = on("level", facets.level);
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
  for (const name of Object.keys(lists) as ReadyName[])
    lists[name] = [...new Set(lists[name].map((asked) => params(asked)))].filter((asked) =>
      maybeReady(name, asked),
    );
  return lists;
}

// Packed, as base64 so they pass between processes.
export type Blocks = {
  // By group: its companies' first pages of jobs.
  jobs: Record<number, string>;
  // By file name: the answers of a run that keeps each kind's files in one.
  answers: Record<string, string>;
};
export type AnswersPart = {
  at: number;
  of: number;
  exchange: (mine: NameCounts) => Promise<readonly NameCounts[]>;
  others: () => Promise<void>;
  // A helper hands its blocks over; the first process gets every process's.
  blocks?: (mine: Blocks) => Promise<readonly Blocks[]>;
};
const ALONE: AnswersPart = {
  at: 0,
  of: 1,
  exchange: async (mine) => [mine],
  others: async () => {},
  blocks: async (mine) => [mine],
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
  // Switched on, the companies' first pages of jobs go inside the members' pages file, not a file a group.
  const inside = part.blocks && process.env.COMPANY_JOBS_PACKED === "1";
  // Switched on, a kind's answers go end to end in one file, each gzip by itself: a browser unpacks no part of Brotli.
  const packed = part.blocks && process.env.READY_PACKED === "1";
  const handOver = inside || packed ? part.blocks : undefined;
  const blocks: Blocks = { jobs: {}, answers: {} };
  let waiting: Promise<void>[] = [];
  const send = async (file: string, text: string) => {
    const bytes = await (packed ? gzipAside(text, { level: 9 }) : brotliAside(text, QUALITY, true));
    stats.bytes += bytes.length;
    if (packed) blocks.answers[file] = bytes.toString("base64");
    else
      await sink.put("public", ofRun(version, file), bytes, {
        type: "application/json",
        cache: CACHE,
        encoding: "br",
      });
  };
  const put = async (file: string, value: unknown) => {
    waiting.push(send(file, JSON.stringify(value)));
    if (waiting.length >= 32) {
      const batch = waiting;
      waiting = [];
      await Promise.all(batch);
    }
  };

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
  const jobFiles = answering.filter((task) => task.companies.length).length;
  // Packed, the first process alone writes them: a file a kind and their list.
  const answerFiles = packed ? (part.at ? 0 : PACKED_FILES) : answering.length;
  // Both switched on, a helper writes nothing: it asks for no room, and the first process plans its bytes.
  const handsAll = packed && inside;
  if (!(handsAll && part.at))
    await sink.begin(
      (answering.length + jobFiles + 4) * 20_000 * (handsAll ? part.of : 1),
      answerFiles + (inside ? 0 : jobFiles) + 4,
    );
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
    // Anyone may download these files, so no job in them has its post's first lines.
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
      if (inside) blocks.jobs[companyShard(companies[0]!)] = bytes.toString("base64");
      else await sink.put("private", `v/${version}/${companyJobsFile(companies[0]!)}`, bytes);
    }
    for (const detail of await Promise.all(companies.map((one) => boardCompany(noDb, one, now))))
      if (detail) made.companies![detail.slug] = detail;
    stats.companies += Object.keys(made.companies ?? {}).length;
    stats.answers += list.length + companies.length;
    await put(file, made);
  });
  await Promise.all(waiting);
  let packedList: string | undefined;
  if (part.at === 0) {
    const { index, pages } = await memberPages(questions.board.filter(hasMemberPages), now);
    const parts = [pages];
    const handed = (await handOver?.(blocks)) ?? [];
    if (packed) {
      packedList = await putPacked(sink, version, now, handed);
      log(`the answers' files packed, their list ${packedList}`);
    }
    if (inside) {
      const all: Blocks["jobs"] = Object.assign({}, ...handed.map(({ jobs }) => jobs));
      for (let group = 0; group < READY_SIZES.companies; group++)
        parts.push(Buffer.from(all[group] ?? "", "base64"));
      let end = 0;
      index.companies = parts.map(({ length }) => (end += length));
      log(`${end - pages.length} bytes of companies' jobs inside the members' pages file`);
    }
    await sink.put("private", `v/${version}/${MEMBER_PAGES.pages}`, Buffer.concat(parts));
    await sink.put("private", `v/${version}/${MEMBER_PAGES.index}`, jsonFile(index));
    done(`${pages.length} bytes of members' pages`);
  } else await handOver?.(blocks);
  done(`${stats.answers} answers and ${stats.companies} companies in ${answering.length} files`);

  // Last, so the browser never looks for an answer that isn't there yet.
  if (part.at === 0) {
    await part.others();
    const newest: NewestAnswers = { version, at: now, sizes: READY_SIZES, packed: packedList };
    await sink.put("public", NEWEST_ANSWERS, Buffer.from(JSON.stringify(newest)), {
      type: "application/json",
      cache: NEWEST_CACHE,
    });
  }
  return stats;
}

// Returns the list's name: with the time in it, a run written again never changes a file a browser holds.
async function putPacked(
  sink: FileSink,
  version: string,
  now: number,
  handed: readonly Blocks[],
): Promise<string> {
  const all: Blocks["answers"] = Object.assign({}, ...handed.map(({ answers }) => answers));
  const at = `packed/${now.toString(36)}`;
  const files = new Map<string, { parts: Buffer[]; end: number }>();
  const list: PackedParts = {};
  for (const name of Object.keys(all).sort()) {
    const file = `${at}.${PACKED_KINDS.exec(name)?.[1] ?? "more"}.bin`;
    const bytes = Buffer.from(all[name]!, "base64");
    const held = files.get(file) ?? { parts: [], end: 0 };
    files.set(file, held);
    held.parts.push(bytes);
    list[name] = [file, held.end, (held.end += bytes.length)];
  }
  // No content-encoding: with one, the CDN gives the whole file to a reader who asks for a part.
  for (const [file, { parts }] of files)
    await sink.put("public", ofRun(version, file), Buffer.concat(parts), {
      type: "application/octet-stream",
      cache: CACHE,
    });
  await sink.put("public", ofRun(version, `${at}.json`), await jsonFileAside(list, QUALITY), {
    type: "application/json",
    cache: LIST_CACHE,
    encoding: "br",
  });
  return `${at}.json`;
}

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

// From the lists' manifest (job-lists.ts runs first): choosing them again is 280 searches.
async function listPages(): Promise<Filters[]> {
  return openLists(await privateObject(LISTS_MANIFEST))
    .map(filtersOf)
    .filter((filters) => filters !== null);
}

export const filtersOf = (page: string): Filters | null => listAt(page)?.params ?? null;

function plainBoard() {
  const parsed = parseBoardQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.query;
}
