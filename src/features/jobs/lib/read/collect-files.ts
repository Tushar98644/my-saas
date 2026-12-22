import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import type { R2Client } from "@/lib/r2/client";
import { bucketName } from "../files/layout";
import type { FileSink } from "../files/sink";

// The collectors' files (collect.ts) on their way to the merge job: through the private bucket, never as an Actions
// artifact, which anyone signed in to GitHub can download from a public repository (they hold every job's apply link
// and post). One gzipped object a collector, v/collect/<run>-<attempt>/<file>.gz: the bucket's 3-day rule on v/
// clears what dropCollected never did, and with no day after v/ it is no job files run to prune.ts.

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

// Returns the object's size. Tried again when the connection drops: a file is up to 100 minutes of reading.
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

// Each collector's newest file of this run into the folder: when only the failed jobs ran again, the other files are
// an earlier attempt's. One that can't be read never stops the others.
export async function fetchCollected(
  store: Store,
  run: number,
  dir: string,
): Promise<{ files: string[]; failed: string[] }> {
  const newest = new Map<string, Part>();
  for (const part of await partsUnder(store, `${PREFIX}${run}-`))
    if (part.attempt > (newest.get(part.name)?.attempt ?? 0)) newest.set(part.name, part);
  await mkdir(dir, { recursive: true });
  const files: string[] = [];
  const failed: string[] = [];
  for (const { key, name } of newest.values()) {
    const file = path.join(dir, name);
    try {
      const bytes = await store.get(bucketName("private"), key);
      if (!bytes) throw new Error(`${key} is gone`);
      await pipeline(Readable.from([bytes]), createGunzip(), createWriteStream(file));
      files.push(name);
    } catch {
      await rm(file, { force: true });
      failed.push(name);
    }
  }
  return { files: files.sort(), failed: failed.sort() };
}

// This run's files and what earlier runs left: a later run has read their boards again.
export async function dropCollected(store: Store, run: number): Promise<number> {
  const old = (await partsUnder(store, PREFIX)).filter((part) => part.run <= run);
  await Promise.all(old.map(({ key }) => store.delete(bucketName("private"), key)));
  return old.length;
}
