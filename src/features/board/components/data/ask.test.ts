import { gzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NEWEST_ANSWERS,
  ofRun,
  READY_SIZES,
  READY_URL,
  readyFile,
  SUGGEST_FILE,
} from "@/features/board/lib/ready";

let bucket: Record<string, unknown>;
let asked: string[];
let ranges: (string | undefined)[];
let signals: (AbortSignal | undefined)[];
// What the CDN does with a Range header: gives the part (206), or the whole file (200).
let givesParts: boolean;
const files = () => asked.filter((url) => url.startsWith(`${READY_URL}/v/`));
const pointer = (version: string) => ({ version, at: Date.now(), sizes: READY_SIZES });

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("NODE_ENV", "production");
  bucket = { [NEWEST_ANSWERS]: pointer("2026-12-21/1-1") };
  asked = [];
  ranges = [];
  signals = [];
  givesParts = true;
  type Init = { headers?: { range?: string }; signal?: AbortSignal };
  vi.stubGlobal("fetch", async (url: string, init?: Init) => {
    asked.push(url);
    if (url.startsWith("/api/")) return Response.json({ from: "api" });
    const body = bucket[url.slice(READY_URL.length + 1)];
    if (!body) return new Response(null, { status: 404 });
    if (!(body instanceof Uint8Array)) return Response.json(body);
    ranges.push(init?.headers?.range);
    signals.push(init?.signal);
    const [, from, last] = /^bytes=(\d+)-(\d+)$/.exec(init?.headers?.range ?? "") ?? [];
    return from && givesParts
      ? new Response(body.slice(Number(from), Number(last) + 1), { status: 206 })
      : new Response(body.slice());
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("a run whose ready answers are gone", () => {
  it("costs one missing file, not one a click, until the pointer is read anew", async () => {
    const { askBoard, askCompany } = await import("./ask");
    for (const role of ["engineering", "design", "sales"])
      expect(await askBoard("board", `role=${role}`)).toEqual({ from: "api" });
    await askCompany("acme");
    expect(files()).toHaveLength(1);

    bucket[NEWEST_ANSWERS] = pointer("2026-12-23/3-1");
    vi.setSystemTime(Date.now() + 6 * 60_000);
    await askBoard("board", "role=design");
    expect(files()).toHaveLength(2);
    expect(files()[1]).toContain("/v/2026-12-23/3-1/answers/board/");
  });

  it("is not told by a question nobody answered ahead, which a whole run lacks too", async () => {
    const { askBoard } = await import("./ask");
    await askBoard("places", "role=design");
    await askBoard("companies", "size=1");
    await askBoard("board", "role=design");
    expect(files()).toHaveLength(3);
  });
});

describe("a run whose answers are packed into a few files", () => {
  const RUN = "2026-12-26/5-1";
  const LIST = "packed/abc.json";
  const BIG = "packed/abc.board.bin";
  const part = (role: string) =>
    gzipSync(JSON.stringify({ at: Date.now(), answers: { [`board?role=${role}`]: { role } } }));
  const fileOf = (role: string) => readyFile("board", `role=${role}`);
  let design: Buffer;
  let sales: Buffer;

  beforeEach(() => {
    [design, sales] = [part("design"), part("sales")];
    expect(fileOf("design")).not.toBe(fileOf("sales"));
    bucket = {
      [NEWEST_ANSWERS]: { ...pointer(RUN), packed: LIST },
      [ofRun(RUN, LIST)]: {
        [fileOf("design")]: [BIG, 0, design.length],
        [fileOf("sales")]: [BIG, design.length, design.length + sales.length],
      },
      [ofRun(RUN, BIG)]: Buffer.concat([design, sales]),
    };
  });

  it("reads the list of parts once, then only the asked answer's own bytes", async () => {
    const { askBoard, readyJson } = await import("./ask");
    // At once: two parts of one file are two reads, and the list is one.
    expect(
      await Promise.all(["sales", "design"].map((role) => askBoard("board", `role=${role}`))),
    ).toEqual([{ role: "sales" }, { role: "design" }]);
    expect(files()).toEqual([LIST, BIG, BIG].map((file) => `${READY_URL}/${ofRun(RUN, file)}`));
    expect(ranges).toEqual([
      `bytes=${design.length}-${design.length + sales.length - 1}`,
      `bytes=0-${design.length - 1}`,
    ]);
    // What the run did not work out ahead is in no list: no file is asked for.
    expect(await askBoard("board", "role=engineering")).toEqual({ from: "api" });
    expect(await readyJson(SUGGEST_FILE)).toBeNull();
    expect(files()).toHaveLength(3);
  });

  it("reads a run that is not packed as before: the whole file under the question's own name", async () => {
    const { askBoard } = await import("./ask");
    const file = ofRun(RUN, fileOf("sales"));
    bucket = {
      [NEWEST_ANSWERS]: pointer(RUN),
      [file]: { at: Date.now(), answers: { "board?role=sales": { role: "sales" } } },
    };
    expect(await askBoard("board", "role=sales")).toEqual({ role: "sales" });
    expect(files()).toEqual([`${READY_URL}/${file}`]);
  });

  it("asks the API when the CDN gives the whole file, or the part is not what the list says", async () => {
    const { askBoard } = await import("./ask");
    givesParts = false;
    expect(await askBoard("board", "role=sales")).toEqual({ from: "api" });
    // The whole file is megabytes: its download is stopped.
    expect(signals.map((signal) => signal?.aborted)).toEqual([true]);
    givesParts = true;
    bucket[ofRun(RUN, BIG)] = Buffer.concat([sales, design]);
    expect(await askBoard("board", "role=design")).toEqual({ from: "api" });
    expect(files()).toHaveLength(3);
  });

  it("asks no file of a browser that can't unpack, and waits no longer than for a file", async () => {
    const { askBoard, readyJson } = await import("./ask");
    vi.stubGlobal("DecompressionStream", undefined);
    expect(await askBoard("board", "role=sales")).toEqual({ from: "api" });
    expect(files()).toHaveLength(0);
    vi.unstubAllGlobals();

    const slow = new Promise<Response>(() => {});
    vi.stubGlobal("fetch", (url: string) => (asked.push(url), slow));
    const started = performance.now();
    expect(await readyJson(() => fileOf("sales"), undefined, 50)).toBeNull();
    expect(performance.now() - started).toBeLessThan(1_000);
    expect(files()).toEqual([`${READY_URL}/${ofRun(RUN, LIST)}`]);
  });

  it("costs one missing file when the run is gone", async () => {
    const { askBoard } = await import("./ask");
    delete bucket[ofRun(RUN, LIST)];
    for (const role of ["sales", "design", "sales"])
      expect(await askBoard("board", `role=${role}`)).toEqual({ from: "api" });
    expect(files()).toHaveLength(1);
  });
});
