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
} from "@/lib/board/ready";

// The board's questions: a ready answer from the public bucket when there is one (src/lib/board/ready.ts), which runs
// nothing on our server, else the API. Answers stay in memory for a while, so going back to a search shows it at once.

// Past this the API is asked instead, however slow the bucket is.
const READY_WAIT_MS = 1_500;
// A company's page waits longer for its files: the server has nothing newer, and crawlers on slow lines made it the
// server's busiest question (2026-12-20).
const COMPANY_WAIT_MS = 4_000;
const KEPT_MS = 10 * 60_000;
const KEPT_MAX = 40;
const kept = new Map<string, { at: number; value: unknown }>();

// Development reads its own job files, so the live site's answers would be about other jobs.
const readyOn = () => process.env.NODE_ENV === "production";

function keep<T>(key: string, value: T): T {
  kept.delete(key);
  kept.set(key, { at: Date.now(), value });
  if (kept.size > KEPT_MAX) kept.delete(kept.keys().next().value!);
  return value;
}

function inHand<T>(key: string): T | null {
  const found = kept.get(key);
  return found && Date.now() - found.at < KEPT_MS ? (found.value as T) : null;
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
  const version = publicFile<{ version: string }>(NEWEST_ANSWERS, undefined, COMPANY_WAIT_MS).then(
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
  const key = readyKey(name, params);
  const known = inHand<T>(key);
  if (known) return known;
  if (readyOn() && maybeReady(name, params)) {
    const ready = await readyJson<ReadyAnswers<T>>(
      readyFile(name, params),
      signal,
      params.startsWith("company=") ? COMPANY_WAIT_MS : READY_WAIT_MS,
    );
    const body = ready && stillFresh(ready.at, params, Date.now()) ? ready.answers[key] : undefined;
    if (body) return keep(key, body);
  }
  const path = name === "board" ? "/api/board" : `/api/board/${name}`;
  const res = await fetch(`${path}${params ? `?${params}` : ""}`, { signal });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return keep(key, (await res.json()) as T);
}

// One company's summary; null when there is no such company.
export async function askCompany<T>(slug: string, signal?: AbortSignal): Promise<T | null> {
  const key = `company:${slug}`;
  const known = inHand<T>(key);
  if (known) return known;
  if (readyOn()) {
    const file = await readyJson<ReadyCompanies<T>>(
      companyFile(companyShard(slug)),
      signal,
      COMPANY_WAIT_MS,
    );
    const found = file && stillFresh(file.at, "", Date.now()) ? file.companies[slug] : undefined;
    if (found) return keep(key, found);
  }
  const res = await fetch(`/api/board/companies/${encodeURIComponent(slug)}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`company ${res.status}`);
  return keep(key, (await res.json()) as T);
}
