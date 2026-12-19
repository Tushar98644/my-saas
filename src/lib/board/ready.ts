// Ready answers (docs/job-files.md "Ready answers"): what the board's common questions answer, worked out on GitHub
// after each run and kept as files in the public bucket, so the browser reads them there and no function runs. This
// module is shared by the writer (src/lib/job-files/ready-answers.ts) and the browser (src/components/board/ask.ts).

export type ReadyName = "board" | "companies" | "places" | "salaries";

// `key` guards against two questions sharing a file name; `at` is when the run's job files were made.
export type ReadyAnswer<T> = { key: string; at: number; body: T };
export type ReadyCompanies<T> = { at: number; companies: Record<string, T> };

// The public bucket's address (job-files/layout.ts DEFAULT_DATA_URL).
export const READY_URL = "https://data.ottosensei.com";
export const READY_PREFIX = "answers";
export const COMPANY_SHARDS = 512;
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
export const readyFile = (name: ReadyName, params: string) =>
  `${READY_PREFIX}/${name}/${hash(readyKey(name, params)).toString(36)}.json`;
export const companyShard = (slug: string) => hash(slug) % COMPANY_SHARDS;
export const companyFile = (slug: string) => `${READY_PREFIX}/company/${companyShard(slug)}.json`;
export const SUGGEST_FILE = `${READY_PREFIX}/suggest.json`;

// Whether a question is of the kind the writer answers ahead of time: one or two choices, near the first page. Others
// would only cost a missing file before the API is asked.
export function maybeReady(name: ReadyName, params: string): boolean {
  const asked = new URLSearchParams(params);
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
