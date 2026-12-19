import {
  companyFile,
  maybeReady,
  READY_URL,
  readyFile,
  readyKey,
  stillFresh,
  type ReadyAnswer,
  type ReadyCompanies,
  type ReadyName,
} from "@/lib/board/ready";

// The board's questions: a ready answer from the public bucket when there is one (src/lib/board/ready.ts), which runs
// nothing on our server, else the API. Answers stay in memory for a while, so going back to a search shows it at once.

// Past this the API is asked instead, however slow the bucket is.
const READY_WAIT_MS = 1_500;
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
export async function publicFile<T>(
  file: string,
  signal?: AbortSignal,
  waitMs = READY_WAIT_MS,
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

export async function askBoard<T>(
  name: ReadyName,
  params: string,
  signal?: AbortSignal,
): Promise<T> {
  const key = readyKey(name, params);
  const known = inHand<T>(key);
  if (known) return known;
  if (readyOn() && maybeReady(name, params)) {
    const ready = await publicFile<ReadyAnswer<T>>(readyFile(name, params), signal);
    if (ready?.key === key && stillFresh(ready.at, params, Date.now()))
      return keep(key, ready.body);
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
    const file = await publicFile<ReadyCompanies<T>>(companyFile(slug), signal);
    const found = file && stillFresh(file.at, "", Date.now()) ? file.companies[slug] : undefined;
    if (found) return keep(key, found);
  }
  const res = await fetch(`/api/board/companies/${encodeURIComponent(slug)}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`company ${res.status}`);
  return keep(key, (await res.json()) as T);
}
