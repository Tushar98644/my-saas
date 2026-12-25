import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { limiter } from "@/lib/r2/at-once";
import { R2Client } from "@/lib/r2/client";
import { bucketName, type Bucket } from "./layout";

export type PutMeta = { type?: string; cache?: string; encoding?: "br" };

export interface FileSink {
  begin(plannedBytes: number, plannedFiles: number): Promise<void>;
  put(bucket: Bucket, key: string, bytes: Uint8Array, meta?: PutMeta): Promise<void>;
}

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

// R2's free plan is 10 GB: this is for both buckets together, with room for a second run beside the live one.
export const R2_MAX_BYTES = 8 * 1024 ** 3;

export class BucketFullError extends Error {
  constructor(readonly bytes: number) {
    super(
      `R2 holds ${(bytes / 1024 ** 3).toFixed(2)} GB with this run, over the ${R2_MAX_BYTES / 1024 ** 3} GB limit: nothing was uploaded.`,
    );
    this.name = "BucketFullError";
  }
}

// The public bucket takes many listing calls and grows slowly: its size is kept and listed again after 7 days.
export const PUBLIC_HELD = "state/public-held.json";
const PUBLIC_HELD_MS = 7 * 24 * 60 * 60 * 1_000;
async function publicBytes(client: R2Client): Promise<number> {
  const bucket = bucketName("private");
  const kept = await client
    .get(bucket, PUBLIC_HELD)
    .then((raw) => JSON.parse(String(raw)) as { bytes?: unknown; at?: unknown } | null)
    .catch(() => null);
  const age = Math.abs(Date.now() - Number(kept?.at));
  if (typeof kept?.bytes === "number" && kept.bytes >= 0 && age < PUBLIC_HELD_MS) return kept.bytes;
  const bytes = await client.bucketBytes(bucketName("public"));
  const note = Buffer.from(JSON.stringify({ bytes, at: Date.now() }));
  // In the writer's plan, so an exact plan still books one usage note on this day.
  await client.budget?.room(1).catch(() => undefined);
  await client
    .put(bucket, PUBLIC_HELD, note, { type: "application/json", essential: true })
    .catch(() => undefined);
  return bytes;
}

// R2 counts a listing as a write for every thousand files, so the daily run lists only once.
const heldFile = () => process.env.R2_HELD_FILE?.trim() || null;
export async function heldBytes(client: R2Client): Promise<number> {
  const file = heldFile();
  const noted = file ? Number((await readFile(file, "utf8").catch(() => "")) || NaN) : NaN;
  if (noted > 0) return noted;
  const [open, closed] = await Promise.all([
    publicBytes(client),
    client.bucketBytes(bucketName("private")),
  ]);
  return open + closed;
}
async function noteHeld(bytes: number): Promise<void> {
  const file = heldFile();
  if (file) await writeFile(file, String(bytes)).catch(() => undefined);
}

// begin() refuses the whole run, before anything is written, when it would pass a limit.
export function r2Sink(client: R2Client, parallel = 32, maxBytes = R2_MAX_BYTES): FileSink {
  let ready = false;
  const limited = limiter(parallel);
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
      await limited(() => client.put(bucketName(bucket), key, bytes, meta));
    },
  };
}
