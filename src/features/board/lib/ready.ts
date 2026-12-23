// Ready answers (docs/job-files.md "Ready answers"): what the board's common questions answer, worked out on GitHub
// after each run and kept in that run's folder in the public bucket, so the browser reads them there and no function
// runs, and never mixes one run's answers with another's jobs. This module is shared by the writer (src/features/jobs/lib/files/ready-answers.ts) and the browser (src/features/board/components/data/ask.ts).

export type ReadyName = "board" | "companies" | "places" | "salaries";

// Several questions share a file, each under its own words (readyKey); `at` is when the run's job files were made.
export type ReadyAnswers<T> = { at: number; answers: Record<string, T> };
export type ReadyCompanies<T> = { at: number; companies: Record<string, T> };
// A city by the words that ask for it ("berlin, germany"): itself, then the cities its page may point to.
export type ReadyCities<T> = { at: number; cities: Record<string, T[]> };

// The public bucket's address (job-files/layout.ts DEFAULT_DATA_URL).
export const READY_URL = "https://data.ottosensei.com";
// Which run's answers to read, written once all of them are there, so the minutes between a run's job files and its
// answers, or a run whose answers failed, keep the run before's and never fall on the server. And a file of them.
export const NEWEST_ANSWERS = "answers.json";
// sizes: how many files each kind of the run's answers lies in; a run that doesn't say has OLD_SIZES.
export type NewestAnswers = { version: string; at: number; sizes?: ReadySizes };
// `jobs` 0: a company's first jobs are in the company's own file; no `cities`: the run has no files of cities.
export type ReadySizes = { companies: number; jobs: number; board?: number; cities?: number };
export const ofRun = (version: string, file: string) => `v/${version}/answers/${file}`;
// R2's free plan counts every file written, so short answers share files, but a page waits for the whole file: the
// counts weigh one against the other. A company's summary and its own first page of jobs (what /company/<slug> opens
// with) lie together, about 40 companies and 27 KB a file, and so do a city's first page of jobs and the cities around it,
// about one city a file. The map's and the company lists' answers are long and few: a file each.
export const READY_SIZES = {
  companies: 1024,
  jobs: 0,
  board: 512,
  cities: 300,
} satisfies ReadySizes;
export const OLD_SIZES: ReadySizes = { companies: 512, jobs: 1024 };
const SALARY_FILES = 64;
export const companyJobs = (slug: string) => `company=${slug}`;
// What a city's page and its panel on the map open with.
export const cityJobs = (where: string) =>
  new URLSearchParams({ companies: "1", where: where.toLowerCase() }).toString();
// From page 2 a search needs an account (page-door.ts), so a public file never holds one.
const READY_PAGES = 1;

const HOUR = 60 * 60 * 1_000;
// A day's run, with room for two that failed: the API reads the same run, so before the next one it has nothing newer to
// say, and every question sent to it is a request to Vercel. Never longer than the bucket keeps a run (3 days,
// docs/job-files.md). "Last 24 hours" goes stale sooner.
const KEPT_MS = 72 * HOUR;
const DAY_VIEW_KEPT_MS = 26 * HOUR;

// cyrb53 (public domain): 53 bits, the same in every browser and on GitHub.
function hash(text: string): number {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
}

export const readyKey = (name: ReadyName, params: string) => `${name}?${params}`;
export function readyFile(
  name: ReadyName,
  params: string,
  sizes: ReadySizes = READY_SIZES,
): string {
  const of = hash(readyKey(name, params));
  const asked = new URLSearchParams(name === "board" ? params : "");
  const where = asked.get("where");
  if (where && sizes.cities && params === cityJobs(where)) return cityFile(where, sizes.cities);
  const company = asked.get("company");
  if (company)
    return sizes.jobs
      ? `company-jobs/${of % sizes.jobs}.json`
      : companyFile(companyShard(company, sizes));
  const files = name === "board" ? (sizes.board ?? 256) : name === "salaries" ? SALARY_FILES : 0;
  return `${name}/${files ? of % files : of.toString(36)}.json`;
}
export const companyShard = (slug: string, sizes: ReadySizes = READY_SIZES) =>
  hash(slug) % sizes.companies;
export const companyFile = (shard: number) => `company/${shard}.json`;
export const cityFile = (where: string, files: number) =>
  `city/${hash(where.toLowerCase()) % files}.json`;
export const SUGGEST_FILE = "suggest.json";

// Whether a question is of the kind the writer answers ahead of time: one or two choices (three for
// a remote role in a place, as the job list pages have), first page. Others would only cost a missing file before the
// API is asked.
export function maybeReady(name: ReadyName, params: string): boolean {
  const asked = new URLSearchParams(params);
  // A company's jobs as its page opens; any filter or later page of them is asked of the API.
  if (name === "board" && asked.has("company")) return asked.size === 1;
  if (asked.has("company") || asked.has("job") || asked.has("currency")) return false;
  // Every role and country of the Salaries page: for an account (salaries.ts).
  if (asked.has("full")) return false;
  const page = Number(asked.get("page") ?? "1");
  if (!(page <= READY_PAGES)) return false;
  asked.delete("page");
  // Two values of one filter; a place's own comma ("berlin, germany") is part of its name.
  for (const [of, value] of asked)
    if (of !== "q" && of !== "where" && value.includes(",")) return false;
  const choices = [...asked.keys()];
  if (name === "companies" || name === "places") return choices.length <= 1;
  if (choices.length === 3)
    return asked.has("q") && asked.has("workplace") && (asked.has("country") || asked.has("where"));
  return choices.length <= 2;
}

export function stillFresh(at: number, params: string, now: number): boolean {
  const kept = new URLSearchParams(params).get("posted") === "24h" ? DAY_VIEW_KEPT_MS : KEPT_MS;
  return now - at < kept;
}
