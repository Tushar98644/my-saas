import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { BucketFullError, heldBytes, R2_MAX_BYTES } from "@/features/jobs/lib/files/sink";
import type { R2Client } from "@/lib/r2/client";

// The archive is written first and the pointer after it, so a reader always finds a whole one.

export const STATE_PREFIX = "state/jobs-db/";
export const POINTER_KEY = `${STATE_PREFIX}current.json`;
export const KEEP_STATES = 2;

const Entry = z.object({ key: z.string(), sha256: z.string(), bytes: z.number() });
export type StateEntry = z.infer<typeof Entry>;

const Pointer = Entry.extend({
  at: z.number(),
  run: z.string(),
  // Runs that began from a restored archive; scripts/db/jobs-cutover.ts waits for at least 1.
  runs: z.number().int().min(0),
  bootstrappedAt: z.number(),
  previous: z.array(Entry).max(2),
});
export type JobDbPointer = z.infer<typeof Pointer>;

export interface StateStore {
  get(key: string): Promise<Buffer | null>;
  put(key: string, bytes: Uint8Array, type?: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<{ key: string; size: number }[]>;
  heldBytes(): Promise<number>;
}

export function r2StateStore(client: R2Client): StateStore {
  const bucket = bucketName("private");
  return {
    get: (key) => client.get(bucket, key),
    put: (key, bytes, type) => client.put(bucket, key, bytes, { type, essential: true }),
    delete: (key) => client.delete(bucket, key),
    list: (prefix) => client.list(bucket, prefix),
    heldBytes: () => heldBytes(client),
  };
}

export function folderStateStore(dir: string): StateStore {
  const file = (key: string) => path.join(dir, ...key.split("/"));
  const walk = async (at: string): Promise<{ key: string; size: number }[]> => {
    const entries = await readdir(at, { withFileTypes: true }).catch(() => []);
    const out: { key: string; size: number }[] = [];
    for (const entry of entries) {
      const full = path.join(at, entry.name);
      if (entry.isDirectory()) out.push(...(await walk(full)));
      else
        out.push({
          key: path.relative(dir, full).split(path.sep).join("/"),
          size: (await stat(full)).size,
        });
    }
    return out;
  };
  return {
    get: (key) => readFile(file(key)).catch(() => null),
    async put(key, bytes) {
      await mkdir(path.dirname(file(key)), { recursive: true });
      await writeFile(file(key), bytes);
    },
    delete: (key) => rm(file(key), { force: true }),
    list: async (prefix) => (await walk(dir)).filter((item) => item.key.startsWith(prefix)),
    heldBytes: async () => (await walk(dir)).reduce((sum, item) => sum + item.size, 0),
  };
}

export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

export async function readPointer(store: StateStore): Promise<JobDbPointer | null> {
  const raw = await store.get(POINTER_KEY);
  if (!raw) return null;
  return Pointer.parse(JSON.parse(raw.toString("utf8")));
}

export class NoStateError extends Error {
  constructor() {
    super(
      "No job database in R2 yet (state/jobs-db/current.json): run the Daily workflow once with bootstrap_job_db (docs/job-files.md).",
    );
    this.name = "NoStateError";
  }
}

export async function fetchState(
  store: StateStore,
  log: (line: string) => void = () => {},
): Promise<{ pointer: JobDbPointer; entry: StateEntry; bytes: Buffer }> {
  const pointer = await readPointer(store);
  if (!pointer) throw new NoStateError();
  for (const entry of [pointer, ...pointer.previous]) {
    const bytes = await store.get(entry.key).catch(() => null);
    if (bytes && bytes.byteLength === entry.bytes && sha256(bytes) === entry.sha256) {
      if (entry.key !== pointer.key)
        log(`::warning::${pointer.key} could not be read whole; restored the older ${entry.key}.`);
      return {
        pointer,
        entry: { key: entry.key, sha256: entry.sha256, bytes: entry.bytes },
        bytes,
      };
    }
    log(`::warning::${entry.key} is missing or does not match its checksum.`);
  }
  throw new Error("No job database archive in R2 matches its checksum: nothing restored.");
}

export function stateKey(now: number, run: string): string {
  const stamp = new Date(now).toISOString().replace(/\D/g, "").slice(0, 14);
  return `${STATE_PREFIX}${stamp}-${run.replace(/[^a-z0-9-]/gi, "").slice(0, 24) || "r"}.tar.zst`;
}

export async function saveState(
  store: StateStore,
  archive: Uint8Array,
  info: { now: number; run: string; runs: number; bootstrap: boolean },
  maxBytes = R2_MAX_BYTES,
): Promise<{ pointer: JobDbPointer; deleted: string[] }> {
  const before = await readPointer(store).catch(() => null);
  // The guard counts what stays: the archives this save drops go once the pointer has moved.
  const stays = new Set(
    before
      ? [before.key, ...before.previous.map((item) => item.key)].slice(0, KEEP_STATES - 1)
      : [],
  );
  const dropped = (await store.list(STATE_PREFIX))
    .filter((item) => item.key !== POINTER_KEY && !stays.has(item.key))
    .reduce((sum, item) => sum + item.size, 0);
  const after = (await store.heldBytes()) - dropped + archive.byteLength;
  if (after > maxBytes) throw new BucketFullError(after);
  const key = stateKey(info.now, info.run);
  const entry: StateEntry = { key, sha256: sha256(archive), bytes: archive.byteLength };
  await store.put(key, archive, "application/zstd");
  const previous = before
    ? [{ key: before.key, sha256: before.sha256, bytes: before.bytes }, ...before.previous].filter(
        (item) => item.key !== key,
      )
    : [];
  const pointer: JobDbPointer = {
    ...entry,
    at: info.now,
    run: info.run,
    runs: info.runs,
    bootstrappedAt: before && !info.bootstrap ? before.bootstrappedAt : info.now,
    previous: previous.slice(0, KEEP_STATES - 1),
  };
  await store.put(POINTER_KEY, Buffer.from(JSON.stringify(pointer)), "application/json");
  const keep = new Set([pointer.key, ...pointer.previous.map((item) => item.key), POINTER_KEY]);
  const deleted: string[] = [];
  for (const item of await store.list(STATE_PREFIX)) {
    if (keep.has(item.key)) continue;
    await store.delete(item.key);
    deleted.push(item.key);
  }
  return { pointer, deleted };
}
