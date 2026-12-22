import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { R2Client } from "@/lib/r2/client";
import { bucketName } from "../files/layout";
import { BucketFullError, r2Sink } from "../files/sink";
import { arriving, dropCollected, endedJobs, sendCollected, type Ended } from "./collect-files";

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
  // What the merge gets, in order, with GitHub's answers one a look (the last one again after that; null: no answer).
  const merged = async (
    client: R2Client,
    run: number,
    looks: (Record<number, string> | null)[],
    { ids = [1, 2, 3], attempt = 1, limitMs = 5_000 } = {},
  ) => {
    const troubles: string[] = [];
    const texts: [string, string][] = [];
    let look = 0;
    let meanwhile = 0;
    const files = arriving(client, {
      ids,
      run,
      attempt,
      dir: await mkdtemp(path.join(dir, "merge-")),
      until: Date.now() + limitMs,
      lookMs: 1,
      ended: async (): Promise<Ended> => {
        const answer = looks[Math.min(look++, looks.length - 1)];
        if (!answer) throw new Error("GitHub answered 502");
        return new Map(Object.entries(answer).map(([id, how]) => [Number(id), how]));
      },
      trouble: (id, why) => troubles.push(`${id}: ${why.replace(/ \(.*/, "")}`),
      meanwhile: async () => void (meanwhile += 1),
    });
    for await (const file of files)
      texts.push([path.basename(file, ".jsonl"), await readFile(file, "utf8")]);
    return { texts, troubles, look, meanwhile };
  };
  const done = (...ids: number[]) => Object.fromEntries(ids.map((id) => [id, "success"]));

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
    expect(await merged(client, 70, [done(1, 2)], { ids: [1, 2] })).toMatchObject({
      troubles: [],
      texts: [
        ["collector-1", line.repeat(5_000)],
        ["collector-2", '{"k":"end"}\n{"k":"sa'],
      ],
    });
  });

  it("are each collector's newest of the run's attempts, and no other run's", async () => {
    const { client } = memoryClient();
    await send(client, 70, 1, 1, "first");
    await send(client, 70, 9, 2, "ninth");
    await send(client, 70, 10, 2, "tenth");
    await send(client, 7, 1, 3, "another run");
    await send(client, 701, 1, 3, "another run");
    // The third's were saved and deleted by the attempt before.
    expect(await merged(client, 70, [done(1, 2, 3)], { attempt: 10 })).toMatchObject({
      troubles: [],
      texts: [
        ["collector-1", "first"],
        ["collector-2", "tenth"],
      ],
    });
  });

  it("are merged in the collectors' order, each once its job is over", async () => {
    const { client } = memoryClient();
    for (const id of [3, 2, 1]) await send(client, 70, 1, id, `read ${id}`);
    const { texts, look, meanwhile } = await merged(client, 70, [
      {},
      done(3),
      done(1, 3),
      done(1, 3),
      done(1, 2, 3),
    ]);
    expect(texts.map(([name]) => name)).toEqual(["collector-1", "collector-2", "collector-3"]);
    expect(look).toBe(5);
    // Before each file, at each look that waited, and after the last.
    expect(meanwhile).toBe(3 + 3 + 1);
  });

  it("are passed over, and named, when a collector failed or is still reading at the limit", async () => {
    const { client } = memoryClient();
    await send(client, 70, 1, 3, "read");
    // An earlier attempt's file of one still reading stays for the re-run.
    await send(client, 70, 1, 2, "old");
    const { texts, troubles } = await merged(client, 70, [{ 1: "cancelled", 3: "success" }], {
      attempt: 2,
      limitMs: 30,
    });
    expect(texts).toEqual([["collector-3", "read"]]);
    expect(troubles).toEqual(["1: its job ended with cancelled", "2: still reading"]);
  });

  it("are known by being there when GitHub doesn't answer", async () => {
    const { client } = memoryClient();
    await send(client, 70, 1, 1, "an earlier attempt's");
    await send(client, 70, 2, 2, "read");
    const { texts, troubles } = await merged(client, 70, [null], {
      ids: [1, 2],
      attempt: 2,
      limitMs: 30,
    });
    expect(texts).toEqual([["collector-2", "read"]]);
    expect(troubles).toEqual(["1: still reading"]);
  });

  it("are over when the newest attempt of their job is", async () => {
    const job = (name: string, run_attempt: number, conclusion: string | null) => ({
      name,
      run_attempt,
      conclusion,
      status: conclusion ? "completed" : "in_progress",
    });
    const jobs = [
      job("Room in R2", 1, "success"),
      job("Collect 1", 1, "success"),
      job("Collect 2", 2, null),
      job("Collect 2", 1, "failure"),
      job("Collect 3", 1, "failure"),
      job("Collect 3", 2, "timed_out"),
      job("daily", 2, null),
    ];
    const ask = vi.fn(async () => Response.json({ jobs })) as unknown as typeof fetch;
    const env = { GITHUB_REPOSITORY: "a/b", GITHUB_RUN_ID: "7" } as unknown as NodeJS.ProcessEnv;
    expect([...(await endedJobs(env, ask))]).toEqual([
      [1, "success"],
      [3, "timed_out"],
    ]);
    const down = vi.fn(async () => new Response("", { status: 502 })) as unknown as typeof fetch;
    await expect(endedJobs(env, down)).rejects.toThrow("502");
  });

  it("are none when no collector sent one, and one that can't be read leaves the others", async () => {
    const { client, objects } = memoryClient();
    expect(await merged(client, 70, [done(1, 2, 3)])).toMatchObject({ troubles: [], texts: [] });
    await send(client, 70, 1, 3, "read");
    objects.set(`${PRIVATE}/v/collect/70-1/collector-2.jsonl.gz`, Buffer.from("not gzip"));
    expect(await merged(client, 70, [done(1, 2, 3)])).toMatchObject({
      troubles: ["2: its file could not be fetched"],
      texts: [["collector-3", "read"]],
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
    await send(client, 70, 1, 2, "too late for the merge");
    await send(client, 71, 1, 1, "a later run");
    objects.set(`${PRIVATE}/v/2026-12-22/70-1/links/b0.bin`, Buffer.from("links"));
    expect(await dropCollected(client, 70, ["collector-1.jsonl"])).toBe(3);
    expect([...objects.keys()].sort()).toEqual([
      `${PRIVATE}/v/2026-12-22/70-1/links/b0.bin`,
      `${PRIVATE}/v/collect/70-1/collector-2.jsonl.gz`,
      `${PRIVATE}/v/collect/71-1/collector-1.jsonl.gz`,
    ]);
  });
});
