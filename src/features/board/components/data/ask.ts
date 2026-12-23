import { ApiClientError, isApiError } from "@/lib/api/account";
import type { ApiErrorBody } from "@/lib/api/types";
import {
  cityFile,
  companyFile,
  companyShard,
  maybeReady,
  NEWEST_ANSWERS,
  ofRun,
  OLD_SIZES,
  READY_URL,
  readyFile,
  readyKey,
  stillFresh,
  type NewestAnswers,
  type ReadyAnswers,
  type ReadyCities,
  type ReadyCompanies,
  type ReadyName,
  type ReadySizes,
} from "@/features/board/lib/ready";

// The board's questions: a ready answer from the public bucket when there is one (src/features/board/lib/ready.ts), which runs
// nothing on our server, else the API. Only the asking is here: queries.ts keeps the answers.

// Past this the API is asked instead, however slow the bucket is. The server has nothing newer, so it is worth a wait:
// at 1.5 s, slow lines and crawlers made these the server's busiest questions (2026-12-20). A bucket that can't be
// reached at all fails at once and doesn't wait.
const READY_WAIT_MS = 4_000;

// Development reads its own job files, so the live site's answers would be about other jobs.
const readyOn = () => process.env.NODE_ENV === "production";

// An answer of our own API. A refusal keeps its status, so only a lost connection or a server error is asked again.
export async function apiJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal, credentials: "same-origin" });
  if (res.ok) return (await res.json()) as T;
  // Its words say what to do: wait, or sign in.
  if (res.status === 429) {
    const { error } = ((await res.json().catch(() => null)) ?? {}) as Partial<ApiErrorBody>;
    if (error) throw new ApiClientError("rate_limited", error.message, 429, error.reason);
  }
  const code = res.status === 404 ? "not_found" : res.status < 500 ? "bad_request" : "server_error";
  throw new ApiClientError(code, `${path.split("?")[0]} ${res.status}`, res.status);
}

// What a list that didn't load says instead of its own words: that this was too much for now.
export const refusedWith = (error: unknown): string | null =>
  isApiError(error, "rate_limited") ? error.message : null;

// The same, null when what it asks about isn't there.
export async function apiJsonOrNull<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  try {
    return await apiJson<T>(path, signal);
  } catch (error) {
    if (isApiError(error, "not_found")) return null;
    throw error;
  }
}

// Two questions a page asks at once share a file (a company and its jobs): it is asked for and read once.
const reading = new Map<string, Promise<unknown>>();
function publicFile<T>(
  file: string,
  signal: AbortSignal | undefined,
  waitMs: number,
): Promise<T | null> {
  const same = reading.get(file) as Promise<T | null> | undefined;
  // One that gave up says nothing about the file for the other.
  if (same) return same.catch(() => readFile<T>(file, signal, waitMs));
  const read = readFile<T>(file, signal, waitMs).finally(() => reading.delete(file));
  reading.set(file, read);
  return read;
}

// The files every run has (ready.ts readyFile); one of the others may be missing because nobody asked its question.
const EVERY_RUN_HAS = /^v\/(.+)\/answers\/(?:board\/|company\/|suggest\.json)/;
// The run that lacks one of them: its files are gone, so nothing more is asked of it until the pointer is read anew. A
// broken run costs one 404 then, not one a click.
let goneRun: string | null = null;

// A public file as JSON; null when there is none, it is late, or the bucket can't be reached.
async function readFile<T>(
  file: string,
  signal: AbortSignal | undefined,
  waitMs: number,
): Promise<T | null> {
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(onAbort, waitMs);
  try {
    const res = await fetch(`${READY_URL}/${file}`, { signal: stop.signal });
    if (res.status === 404) goneRun = EVERY_RUN_HAS.exec(file)?.[1] ?? goneRun;
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

// Which run's answers are the newest: asked once, then again every few minutes. A failed read isn't kept.
const RUN_KEPT_MS = 5 * 60_000;
let newest: { at: number; run: Promise<NewestAnswers | null> } | null = null;
function newestRun(): Promise<NewestAnswers | null> {
  if (newest && Date.now() - newest.at < RUN_KEPT_MS) return newest.run;
  goneRun = null;
  const run = publicFile<NewestAnswers>(NEWEST_ANSWERS, undefined, READY_WAIT_MS).then((latest) => {
    if (!latest && newest?.run === run) newest = null;
    return latest;
  });
  newest = { at: Date.now(), run };
  return run;
}
// Ahead of the first search, so that one waits for a single file.
if (typeof window !== "undefined" && readyOn()) void newestRun();

const after = (ms: number) => new Promise<null>((done) => setTimeout(() => done(null), ms));

// A file of the newest run's answers, named by how many files that run has; null as publicFile's.
export async function readyJson<T>(
  file: string | ((sizes: ReadySizes) => string | null),
  signal?: AbortSignal,
  waitMs = READY_WAIT_MS,
): Promise<T | null> {
  const started = performance.now();
  const run = await Promise.race([newestRun(), after(waitMs)]);
  if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
  const left = waitMs - (performance.now() - started);
  if (!run || run.version === goneRun || left <= 0) return null;
  const name = typeof file === "string" ? file : file(run.sizes ?? OLD_SIZES);
  return name === null ? null : publicFile<T>(ofRun(run.version, name), signal, left);
}

export async function askBoard<T>(
  name: ReadyName,
  params: string,
  signal?: AbortSignal,
): Promise<T> {
  if (readyOn() && maybeReady(name, params)) {
    const ready = await readyJson<ReadyAnswers<T>>(
      (sizes) => readyFile(name, params, sizes),
      signal,
    );
    const body =
      ready && stillFresh(ready.at, params, Date.now())
        ? ready.answers[readyKey(name, params)]
        : undefined;
    if (body) return body;
  }
  const path = name === "board" ? "/api/board" : `/api/board/${name}`;
  return apiJson<T>(`${path}${params ? `?${params}` : ""}`, signal);
}

// A city and the ones its page may point to, from its own small file; null when the newest run has none of it.
export async function askCity<T>(where: string, signal?: AbortSignal): Promise<T[] | null> {
  if (!readyOn()) return null;
  const file = await readyJson<ReadyCities<T>>(
    ({ cities }) => (cities ? cityFile(where, cities) : null),
    signal,
  );
  return (
    (file && stillFresh(file.at, "", Date.now()) && file.cities?.[where.toLowerCase()]) || null
  );
}

// One company's summary; null when there is no such company.
export async function askCompany<T>(address: string, signal?: AbortSignal): Promise<T | null> {
  const slug = address.toLowerCase();
  if (readyOn()) {
    const file = await readyJson<ReadyCompanies<T>>(
      (sizes) => companyFile(companyShard(slug, sizes)),
      signal,
    );
    // The file holds every company of its shard with an open job, so one it lacks has none: the API reads the same run.
    if (file && stillFresh(file.at, "", Date.now()))
      return Object.hasOwn(file.companies, slug) ? file.companies[slug]! : null;
  }
  return apiJsonOrNull<T>(`/api/board/companies/${encodeURIComponent(slug)}`, signal);
}
