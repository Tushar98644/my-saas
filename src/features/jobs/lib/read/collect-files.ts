import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import type { R2Client } from "@/lib/r2/client";
import { bucketName } from "../files/layout";
import type { FileSink } from "../files/sink";

// Never an Actions artifact, which anyone can download: these files hold apply links and posts.

const PREFIX = "v/collect/";

type Part = { key: string; run: number; attempt: number; name: string };

function partOf(key: string): Part | null {
  const found = /^v\/collect\/(\d+)-(\d+)\/([\w-]+\.jsonl)\.gz$/.exec(key);
  return found && { key, run: Number(found[1]), attempt: Number(found[2]), name: found[3]! };
}

type Store = Pick<R2Client, "get" | "list" | "delete">;

async function partsUnder(store: Store, prefix: string): Promise<Part[]> {
  const items = await store.list(bucketName("private"), prefix);
  return items.flatMap(({ key }) => partOf(key) ?? []);
}

// Tried again when the connection drops: a file is up to 100 minutes of reading.
export async function sendCollected(
  sink: FileSink,
  file: string,
  { run, attempt, waitMs = 5_000 }: { run: number; attempt: number; waitMs?: number },
): Promise<number> {
  const packed = `${file}.gz`;
  await pipeline(createReadStream(file), createGzip(), createWriteStream(packed));
  const bytes = await readFile(packed);
  await sink.begin(bytes.byteLength, 1);
  const key = `${PREFIX}${run}-${attempt}/${path.basename(packed)}`;
  for (let tries = 1; ; tries++) {
    try {
      await sink.put("private", key, bytes, { type: "application/gzip" });
      return bytes.byteLength;
    } catch (error) {
      if (tries >= 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs * tries));
    }
  }
}

// When only the failed jobs ran again, the others' files are an earlier attempt's.
async function fetchCollected(
  store: Store,
  run: number,
  name: string,
  dir: string,
): Promise<string | null> {
  const parts = (await partsUnder(store, `${PREFIX}${run}-`)).filter((part) => part.name === name);
  const newest = parts.sort((a, b) => b.attempt - a.attempt)[0];
  if (!newest) return null;
  const file = path.join(dir, name);
  await mkdir(dir, { recursive: true });
  try {
    const bytes = await store.get(bucketName("private"), newest.key);
    if (!bytes) throw new Error(`${newest.key} is gone`);
    await pipeline(Readable.from([bytes]), createGunzip(), createWriteStream(file));
    return file;
  } catch (error) {
    await rm(file, { force: true });
    throw error;
  }
}

export type Ended = ReadonlyMap<number, string>;

// Needs `actions: read`; a job that ran again counts as its newest.
export async function endedJobs(env = process.env, ask: typeof fetch = fetch): Promise<Ended> {
  const reply = await ask(
    `${env.GITHUB_API_URL ?? "https://api.github.com"}/repos/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}/jobs?filter=all&per_page=100`,
    {
      headers: { authorization: `Bearer ${env.GITHUB_TOKEN}` },
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!reply.ok) throw new Error(`GitHub answered ${reply.status}`);
  type Job = { name: string; status: string; conclusion: string | null; run_attempt: number };
  const { jobs } = (await reply.json()) as { jobs: Job[] };
  const newest = new Map<number, Job>();
  for (const job of jobs) {
    const id = Number(/^Collect (\d+)$/.exec(job.name)?.[1]);
    if (id && job.run_attempt >= (newest.get(id)?.run_attempt ?? 0)) newest.set(id, job);
  }
  return new Map(
    [...newest].flatMap(([id, job]) =>
      job.status === "completed" ? [[id, job.conclusion ?? "unknown"] as const] : [],
    ),
  );
}

// The order never changes: of two employers' copies of one new job, the first one's is kept.
export async function* arriving(
  store: Store,
  {
    ids,
    run,
    attempt,
    dir,
    until,
    ended,
    trouble,
    meanwhile = async () => {},
    lookMs = 30_000,
  }: {
    ids: readonly number[];
    run: number;
    attempt: number;
    dir: string;
    until: number;
    ended: () => Promise<Ended>;
    trouble: (id: number, why: string) => void;
    meanwhile?: () => Promise<void>;
    lookMs?: number;
  },
): AsyncGenerator<string> {
  const nameOf = (id: number) => `collector-${id}.jsonl`;
  const sent = async (): Promise<Ended> => {
    const names = (await partsUnder(store, `${PREFIX}${run}-${attempt}/`)).map(({ name }) => name);
    return new Map(ids.flatMap((id) => (names.includes(nameOf(id)) ? [[id, "success"]] : [])));
  };
  let over: Ended = new Map();
  for (const id of ids) {
    await meanwhile();
    while (!over.has(id)) {
      over = await ended().catch(() => sent().catch(() => over));
      const left = until - Date.now();
      if (over.has(id) || left <= 0) break;
      const looked = Date.now();
      await meanwhile();
      const rest = Math.min(lookMs, left) - (Date.now() - looked);
      if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest));
    }
    const how = over.get(id);
    if (how !== "success") trouble(id, how ? `its job ended with ${how}` : "still reading");
    if (!how) continue;
    try {
      const file = await fetchCollected(store, run, nameOf(id), dir);
      if (file) yield file;
    } catch (error) {
      trouble(id, `its file could not be fetched (${String(error)})`);
    }
  }
  await meanwhile();
}

// Only files this merge saved: one that came too late stays for a re-run.
export async function dropCollected(
  store: Store,
  run: number,
  merged: readonly string[],
): Promise<number> {
  const old = (await partsUnder(store, PREFIX)).filter(
    (part) => part.run < run || (part.run === run && merged.includes(part.name)),
  );
  await Promise.all(old.map(({ key }) => store.delete(bucketName("private"), key)));
  return old.length;
}
