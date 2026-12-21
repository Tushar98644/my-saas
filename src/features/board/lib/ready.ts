// Ready answers (docs/job-files.md "Ready answers"): what the board's common questions answer, worked out on GitHub
// after each run and kept in that run's folder in the public bucket, so the browser reads them there and no function
// runs, and never mixes one run's answers with another's jobs. This module is shared by the writer (src/features/jobs/lib/files/ready-answers.ts) and the browser (src/features/board/components/ask.ts).

export type ReadyName = "board" | "companies" | "places" | "salaries";

// Several questions share a file, each under its own words (readyKey); `at` is when the run's job files were made.
export type ReadyAnswers<T> = { at: number; answers: Record<string, T> };
export type ReadyCompanies<T> = { at: number; companies: Record<string, T> };

// The public bucket's address (job-files/layout.ts DEFAULT_DATA_URL).
export const READY_URL = "https://data.ottosensei.com";
// Which run's answers to read, written once all of them are there, so the minutes between a run's job files and its
// answers, or a run whose answers failed, keep the run before's and never fall on the server. And a file of them.
export const NEWEST_ANSWERS = "answers.json";
export const ofRun = (version: string, file: string) => `v/${version}/answers/${file}`;
// R2's free plan counts every file written, so short answers share files, about ten to one. The map's and the company
// lists' are long and few: one each.
const SHARED_FILES: Partial<Record<ReadyName, number>> = { board: 256, salaries: 64 };
export const COMPANY_SHARDS = 512;
// Each company's own first page of jobs, what /company/<slug> opens with: many companies a file, few enough to load fast.
export const COMPANY_JOB_FILES = 1024;
export const companyJobs = (slug: string) => `company=${slug}`;
export const READY_PAGES = 3;

const HOUR = 60 * 60 * 1_000;
// A day's run, with room for a late one; past it the API answers. "Last 24 hours" goes stale sooner.
const KEPT_MS = 36 * HOUR;
const DAY_VIEW_KEPT_MS = 12 * HOUR;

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
export function readyFile(name: ReadyName, params: string): string {
  const of = hash(readyKey(name, params));
  if (name === "board" && params.startsWith("company="))
    return `company-jobs/${of % COMPANY_JOB_FILES}.json`;
  const files = SHARED_FILES[name];
  return `${name}/${files ? of % files : of.toString(36)}.json`;
}
export const companyShard = (slug: string) => hash(slug) % COMPANY_SHARDS;
export const companyFile = (shard: number) => `company/${shard}.json`;
export const SUGGEST_FILE = "suggest.json";

// Whether a question is of the kind the writer answers ahead of time: one or two choices, near the first page. Others
// would only cost a missing file before the API is asked.
export function maybeReady(name: ReadyName, params: string): boolean {
  const asked = new URLSearchParams(params);
  // A company's jobs as its page opens; any filter or later page of them is asked of the API.
  if (name === "board" && asked.has("company")) return asked.size === 1;
  if (asked.has("company") || asked.has("job") || asked.has("currency")) return false;
  const page = Number(asked.get("page") ?? "1");
  if (!(page <= READY_PAGES)) return false;
  asked.delete("page");
  // Two values of one filter; a place's own comma ("berlin, germany") is part of its name.
  for (const [of, value] of asked)
    if (of !== "q" && of !== "where" && value.includes(",")) return false;
  const choices = [...asked.keys()];
  if (name === "companies" || name === "places") return choices.length <= 1;
  return choices.length <= 2;
}

export function stillFresh(at: number, params: string, now: number): boolean {
  const kept = new URLSearchParams(params).get("posted") === "24h" ? DAY_VIEW_KEPT_MS : KEPT_MS;
  return now - at < kept;
}
