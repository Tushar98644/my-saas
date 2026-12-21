import { ApiClientError, isApiError } from "@/lib/api/account";
import {
  companyFile,
  companyShard,
  maybeReady,
  NEWEST_ANSWERS,
  ofRun,
  READY_URL,
  readyFile,
  readyKey,
  stillFresh,
  type ReadyAnswers,
  type ReadyCompanies,
  type ReadyName,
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
  const code = res.status === 404 ? "not_found" : res.status < 500 ? "bad_request" : "server_error";
  throw new ApiClientError(code, `${path.split("?")[0]} ${res.status}`, res.status);
}

// The same, null when what it asks about isn't there.
export async function apiJsonOrNull<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  try {
    return await apiJson<T>(path, signal);
  } catch (error) {
    if (isApiError(error, "not_found")) return null;
    throw error;
  }
}

// A public file as JSON; null when there is none, it is late, or the bucket can't be reached.
async function publicFile<T>(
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
let newest: { at: number; version: Promise<string | null> } | null = null;
function newestRun(): Promise<string | null> {
  if (newest && Date.now() - newest.at < RUN_KEPT_MS) return newest.version;
  const version = publicFile<{ version: string }>(NEWEST_ANSWERS, undefined, READY_WAIT_MS).then(
    (latest) => {
      if (!latest && newest?.version === version) newest = null;
      return latest?.version ?? null;
    },
  );
  newest = { at: Date.now(), version };
  return version;
}
// Ahead of the first search, so that one waits for a single file.
if (typeof window !== "undefined" && readyOn()) void newestRun();

const after = (ms: number) => new Promise<null>((done) => setTimeout(() => done(null), ms));

// A file of the newest run's answers; null as publicFile's.
export async function readyJson<T>(
  file: string,
  signal?: AbortSignal,
  waitMs = READY_WAIT_MS,
): Promise<T | null> {
  const started = performance.now();
  const version = await Promise.race([newestRun(), after(waitMs)]);
  if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
  const left = waitMs - (performance.now() - started);
  return version && left > 0 ? publicFile<T>(ofRun(version, file), signal, left) : null;
}

export async function askBoard<T>(
  name: ReadyName,
  params: string,
  signal?: AbortSignal,
): Promise<T> {
  if (readyOn() && maybeReady(name, params)) {
    const ready = await readyJson<ReadyAnswers<T>>(readyFile(name, params), signal);
    const body =
      ready && stillFresh(ready.at, params, Date.now())
        ? ready.answers[readyKey(name, params)]
        : undefined;
    if (body) return body;
  }
  const path = name === "board" ? "/api/board" : `/api/board/${name}`;
  return apiJson<T>(`${path}${params ? `?${params}` : ""}`, signal);
}

// One company's summary; null when there is no such company.
export async function askCompany<T>(address: string, signal?: AbortSignal): Promise<T | null> {
  const slug = address.toLowerCase();
  if (readyOn()) {
    const file = await readyJson<ReadyCompanies<T>>(companyFile(companyShard(slug)), signal);
    // The file holds every company of its shard with an open job, so one it lacks has none: the API reads the same run.
    if (file && stillFresh(file.at, "", Date.now()))
      return Object.hasOwn(file.companies, slug) ? file.companies[slug]! : null;
  }
  return apiJsonOrNull<T>(`/api/board/companies/${encodeURIComponent(slug)}`, signal);
}
