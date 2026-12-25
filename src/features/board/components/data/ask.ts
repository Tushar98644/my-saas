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
  type PackedParts,
  type ReadyAnswers,
  type ReadyCities,
  type ReadyCompanies,
  type ReadyName,
  type ReadySizes,
} from "@/features/board/lib/ready";

const READY_WAIT_MS = 4_000;

// Development reads its own job files, so the live site's answers would be about other jobs.
const readyOn = () => process.env.NODE_ENV === "production";

// A refusal keeps its status, so only a lost connection or a server error is asked again.
export async function apiJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal, credentials: "same-origin" });
  if (res.ok) return (await res.json()) as T;
  if (res.status === 429) {
    const { error } = ((await res.json().catch(() => null)) ?? {}) as Partial<ApiErrorBody>;
    if (error) throw new ApiClientError("rate_limited", error.message, 429, error.reason);
  }
  const code = res.status === 404 ? "not_found" : res.status < 500 ? "bad_request" : "server_error";
  throw new ApiClientError(code, `${path.split("?")[0]} ${res.status}`, res.status);
}

export const refusedWith = (error: unknown): string | null =>
  isApiError(error, "rate_limited") ? error.message : null;

export async function apiJsonOrNull<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  try {
    return await apiJson<T>(path, signal);
  } catch (error) {
    if (isApiError(error, "not_found")) return null;
    throw error;
  }
}

type Part = PackedParts[string];
const reading = new Map<string, Promise<unknown>>();
function publicFile<T>(
  file: string,
  signal: AbortSignal | undefined,
  waitMs: number,
  part?: Part,
): Promise<T | null> {
  const key = part ? file + part[1] : file;
  const same = reading.get(key) as Promise<T | null> | undefined;
  if (same) return same.catch(() => readFile<T>(file, signal, waitMs, part));
  const read = readFile<T>(file, signal, waitMs, part).finally(() => reading.delete(key));
  reading.set(key, read);
  return read;
}

const EVERY_RUN_HAS = /^v\/(.+)\/answers\/(?:board\/|company\/|suggest\.json|packed\/)/;
// A run whose files are gone isn't asked again until the pointer is read anew: one 404, not many.
let goneRun: string | null = null;

async function readFile<T>(
  file: string,
  signal: AbortSignal | undefined,
  waitMs: number,
  part?: Part,
): Promise<T | null> {
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(onAbort, waitMs);
  try {
    const res = await fetch(`${READY_URL}/${file}`, {
      signal: stop.signal,
      ...(part && { headers: { range: `bytes=${part[1]}-${part[2] - 1}` } }),
    });
    if (res.status === 404) goneRun = EVERY_RUN_HAS.exec(file)?.[1] ?? goneRun;
    if (part) {
      // Each part is gzip by itself.
      if (res.status === 206)
        return (await new Response(
          res.body!.pipeThrough(new DecompressionStream("gzip")),
        ).json()) as T;
      // Any other answer may be the whole file on its way: it is stopped, and the API asked.
      stop.abort();
      return null;
    }
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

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
if (typeof window !== "undefined" && readyOn()) void newestRun();

const after = (ms: number) => new Promise<null>((done) => setTimeout(() => done(null), ms));

// Each writing of a run names its list anew and never changes it, so one read lasts.
let parts: { of: string; list: Promise<PackedParts | null> } | null = null;
function partsOf(of: string): Promise<PackedParts | null> {
  if (parts?.of === of) return parts.list;
  const list = publicFile<PackedParts>(of, undefined, READY_WAIT_MS).then((read) => {
    if (!read && parts?.list === list) parts = null;
    return read;
  });
  parts = { of, list };
  return list;
}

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
  if (name === null) return null;
  if (!run.packed) return publicFile<T>(ofRun(run.version, name), signal, left);
  // Safari before 16.4 and Firefox before 113 can't unpack a part: they ask the API.
  if (typeof DecompressionStream === "undefined") return null;
  const list = await Promise.race([partsOf(ofRun(run.version, run.packed)), after(left)]);
  if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
  const part = list?.[name];
  const rest = waitMs - (performance.now() - started);
  return part && rest > 0 ? publicFile<T>(ofRun(run.version, part[0]), signal, rest, part) : null;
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

export async function askCompany<T>(address: string, signal?: AbortSignal): Promise<T | null> {
  const slug = address.toLowerCase();
  if (readyOn()) {
    const file = await readyJson<ReadyCompanies<T>>(
      (sizes) => companyFile(companyShard(slug, sizes)),
      signal,
    );
    // The file holds every company of its shard with an open job, so one it lacks has none.
    if (file && stillFresh(file.at, "", Date.now()))
      return Object.hasOwn(file.companies, slug) ? file.companies[slug]! : null;
  }
  return apiJsonOrNull<T>(`/api/board/companies/${encodeURIComponent(slug)}`, signal);
}
