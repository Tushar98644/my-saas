import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { R2Client } from "@/lib/r2/client";
import { bucketName, type Bucket } from "./layout";

// Where the exporter writes: R2 (the daily workflow) or a local folder (dev, tests).

// encoding: how the bytes are packed (Content-Encoding), which every browser opens on its own.
export type PutMeta = { type?: string; cache?: string; encoding?: "br" };

export interface FileSink {
  // Called once before the first put, with about how many bytes and files the run will write.
  begin(plannedBytes: number, plannedFiles: number): Promise<void>;
  put(bucket: Bucket, key: string, bytes: Uint8Array, meta?: PutMeta): Promise<void>;
}

// A folder with public/ and private/ in it, as the buckets hold them.
export function localSink(dir: string): FileSink {
  return {
    async begin() {},
    async put(bucket, key, bytes) {
      const file = path.join(dir, bucket, key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
    },
  };
}

// The owner's limit (2026-12-18): R2's free 10 GB, with room. Both buckets together.
export const R2_MAX_BYTES = 5 * 1024 ** 3;

export class BucketFullError extends Error {
  constructor(readonly bytes: number) {
    super(
      `R2 holds ${(bytes / 1024 ** 3).toFixed(2)} GB with this run, over the ${R2_MAX_BYTES / 1024 ** 3} GB limit: nothing was uploaded.`,
    );
    this.name = "BucketFullError";
  }
}

// What both buckets hold. R2 counts a listing as a write for every thousand files in it (45 a time), so the daily run
// lists once and notes the sum in R2_HELD_FILE for its later steps, each adding what it is about to write.
const heldFile = () => process.env.R2_HELD_FILE?.trim() || null;
export async function heldBytes(client: R2Client): Promise<number> {
  const file = heldFile();
  const noted = file ? Number((await readFile(file, "utf8").catch(() => "")) || NaN) : NaN;
  if (noted > 0) return noted;
  const [open, closed] = await Promise.all([
    client.bucketBytes(bucketName("public")),
    client.bucketBytes(bucketName("private")),
  ]);
  return open + closed;
}
async function noteHeld(bytes: number): Promise<void> {
  const file = heldFile();
  if (file) await writeFile(file, String(bytes)).catch(() => undefined);
}

// Uploads at most `parallel` files at once. begin() lists both buckets first and refuses the whole run (nothing
// written) when what they hold plus this run would pass R2_MAX_BYTES, or its files the month's writes (r2/budget.ts).
export function r2Sink(client: R2Client, parallel = 32, maxBytes = R2_MAX_BYTES): FileSink {
  let ready = false;
  let running = 0;
  const waiting: (() => void)[] = [];
  const slot = async () => {
    if (running < parallel) {
      running++;
      return;
    }
    // A finished upload hands its slot straight to the next one waiting.
    await new Promise<void>((resolve) => waiting.push(resolve));
  };
  const release = () => {
    const next = waiting.shift();
    if (next) next();
    else running--;
  };
  return {
    async begin(plannedBytes, plannedFiles) {
      await client.budget?.room(plannedFiles);
      const held = (await heldBytes(client)) + plannedBytes;
      if (held > maxBytes) throw new BucketFullError(held);
      await noteHeld(held);
      ready = true;
    },
    async put(bucket, key, bytes, meta) {
      if (!ready) throw new Error("r2Sink.begin() must run before any upload");
      await slot();
      try {
        await client.put(bucketName(bucket), key, bytes, meta);
      } finally {
        release();
      }
    },
  };
}
