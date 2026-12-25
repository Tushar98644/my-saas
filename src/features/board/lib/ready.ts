// Kept in the run's own folder, so one run's answers never mix with another's jobs.

export type ReadyName = "board" | "companies" | "places" | "salaries";

export type ReadyAnswers<T> = { at: number; answers: Record<string, T> };
export type ReadyCompanies<T> = { at: number; companies: Record<string, T> };
export type ReadyCities<T> = { at: number; cities: Record<string, T[]> };

export const READY_URL = "https://data.ottosensei.com";
// Written once all of a run's answers are there; until then the run before's are read.
export const NEWEST_ANSWERS = "answers.json";
// packed: the run keeps each kind's files end to end in one, and this names its list of where they lie.
export type NewestAnswers = { version: string; at: number; sizes?: ReadySizes; packed?: string };
// By the name a file has in a run that isn't packed: the file that holds it, its first byte, its end.
export type PackedParts = Record<string, readonly [file: string, from: number, to: number]>;
export type ReadySizes = { companies: number; jobs: number; board?: number; cities?: number };
export const ofRun = (version: string, file: string) => `v/${version}/answers/${file}`;
// R2's free plan counts each file written, so short answers share files; a page waits for a whole one.
export const READY_SIZES = {
  companies: 512,
  jobs: 0,
  board: 512,
  cities: 300,
} satisfies ReadySizes;
export const OLD_SIZES: ReadySizes = { companies: 512, jobs: 1024 };
const SALARY_FILES = 64;
export const companyJobs = (slug: string) => `company=${slug}`;
export const cityJobs = (where: string) =>
  new URLSearchParams({ companies: "1", where: where.toLowerCase() }).toString();
// From page 2 a search needs an account, so a public file never holds one.
const READY_PAGES = 1;

const HOUR = 60 * 60 * 1_000;
// Never longer than the bucket keeps a run (3 days, docs/job-files.md).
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
  const files = name === "board" ? (sizes.board ?? 256) : name === "salaries" ? SALARY_FILES : 0;
  return `${name}/${files ? of % files : of.toString(36)}.json`;
}
export const companyShard = (slug: string, sizes: ReadySizes = READY_SIZES) =>
  hash(slug) % sizes.companies;
export const companyFile = (shard: number) => `company/${shard}.json`;
export const cityFile = (where: string, files: number) =>
  `city/${hash(where.toLowerCase()) % files}.json`;
export const SUGGEST_FILE = "suggest.json";

export function maybeReady(name: ReadyName, params: string): boolean {
  const asked = new URLSearchParams(params);
  if (asked.has("company") || asked.has("job") || asked.has("currency")) return false;
  if (asked.has("full")) return false;
  const page = Number(asked.get("page") ?? "1");
  if (!(page <= READY_PAGES)) return false;
  asked.delete("page");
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
