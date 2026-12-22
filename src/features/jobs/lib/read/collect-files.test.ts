import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { R2Client } from "@/lib/r2/client";
import { bucketName } from "../files/layout";
import { BucketFullError, r2Sink } from "../files/sink";
import { dropCollected, fetchCollected, sendCollected } from "./collect-files";

const PRIVATE = bucketName("private");

// Both buckets in memory: only what these files use of the client.
function memoryClient() {
  const objects = new Map<string, Buffer>();
  const put = vi.fn(async (bucket: string, key: string, bytes: Uint8Array) => {
    objects.set(`${bucket}/${key}`, Buffer.from(bytes));
  });
  const list = async (bucket: string, prefix = "") =>
    [...objects]
      .filter(([name]) => name.startsWith(`${bucket}/${prefix}`))
      .map(([name, bytes]) => ({ key: name.slice(bucket.length + 1), size: bytes.length }));
  const client = {
    budget: null,
    put,
    list,
    get: async (bucket: string, key: string) => objects.get(`${bucket}/${key}`) ?? null,
    delete: async (bucket: string, key: string) => void objects.delete(`${bucket}/${key}`),
    bucketBytes: async (bucket: string) =>
      (await list(bucket)).reduce((sum, { size }) => sum + size, 0),
  } as unknown as R2Client;
  return { client, objects, put };
}

describe("the collectors' files on their way to the merge", () => {
  let dir = "";
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "collect-files-"));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  const send = async (client: R2Client, run: number, attempt: number, id: number, text: string) => {
    const file = path.join(dir, `collector-${id}.jsonl`);
    await writeFile(file, text);
    return sendCollected(r2Sink(client), file, { run, attempt, waitMs: 0 });
  };
  const fetched = async (client: R2Client, run: number) => {
    const out = await mkdtemp(path.join(dir, "merge-"));
    const { failed } = await fetchCollected(client, run, out);
    const texts: Record<string, string> = {};
    for (const name of await readdir(out))
      texts[name] = await readFile(path.join(out, name), "utf8");
    return { failed, texts };
  };

  it("go through the private bucket alone, one object each", async () => {
    const { client, objects, put } = memoryClient();
    const line = '{"k":"save","url":"https://jobs.example.com/1"}\n';
    await send(client, 70, 1, 1, line.repeat(5_000));
    await send(client, 70, 1, 2, '{"k":"end"}\n{"k":"sa');
    expect(put).toHaveBeenCalledTimes(2);
    expect([...objects.keys()]).toEqual([
      `${PRIVATE}/v/collect/70-1/collector-1.jsonl.gz`,
      `${PRIVATE}/v/collect/70-1/collector-2.jsonl.gz`,
    ]);
    expect(await fetched(client, 70)).toEqual({
      failed: [],
      texts: {
        "collector-1.jsonl": line.repeat(5_000),
        "collector-2.jsonl": '{"k":"end"}\n{"k":"sa',
      },
    });
  });

  it("are each collector's newest of the run's attempts, and no other run's", async () => {
    const { client } = memoryClient();
    await send(client, 70, 1, 1, "first");
    await send(client, 70, 9, 2, "ninth");
    await send(client, 70, 10, 2, "tenth");
    await send(client, 7, 1, 3, "another run");
    await send(client, 701, 1, 3, "another run");
    expect((await fetched(client, 70)).texts).toEqual({
      "collector-1.jsonl": "first",
      "collector-2.jsonl": "tenth",
    });
  });

  it("are none when no collector sent one, and one that can't be read leaves the others", async () => {
    const { client, objects } = memoryClient();
    expect(await fetched(client, 70)).toEqual({ failed: [], texts: {} });
    await send(client, 70, 1, 1, "read");
    objects.set(`${PRIVATE}/v/collect/70-1/collector-2.jsonl.gz`, Buffer.from("not gzip"));
    expect(await fetched(client, 70)).toEqual({
      failed: ["collector-2.jsonl"],
      texts: { "collector-1.jsonl": "read" },
    });
  });

  it("are sent again after a dropped connection, and not past the buckets' limit", async () => {
    const { client, objects, put } = memoryClient();
    put.mockRejectedValueOnce(new Error("ECONNRESET"));
    await send(client, 70, 1, 1, "read");
    expect(put).toHaveBeenCalledTimes(2);
    expect(objects.size).toBe(1);
    await expect(
      sendCollected(r2Sink(client, 1, 10), path.join(dir, "collector-1.jsonl"), {
        run: 71,
        attempt: 1,
      }),
    ).rejects.toThrow(BucketFullError);
    expect(objects.size).toBe(1);
  });

  it("go with those of earlier runs once merged, and nothing else does", async () => {
    const { client, objects } = memoryClient();
    await send(client, 69, 1, 1, "left behind");
    await send(client, 70, 1, 1, "merged");
    await send(client, 70, 2, 1, "merged");
    await send(client, 71, 1, 1, "a later run");
    objects.set(`${PRIVATE}/v/2026-12-22/70-1/links/b0.bin`, Buffer.from("links"));
    expect(await dropCollected(client, 70)).toBe(3);
    expect([...objects.keys()].sort()).toEqual([
      `${PRIVATE}/v/2026-12-22/70-1/links/b0.bin`,
      `${PRIVATE}/v/collect/71-1/collector-1.jsonl.gz`,
    ]);
  });
});
