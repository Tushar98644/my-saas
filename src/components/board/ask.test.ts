import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companyFile, readyFile, readyKey } from "@/lib/board/ready";

const DATA = "https://data.ottosensei.com/";
let files: Record<string, unknown> = {};
let asked: string[] = [];
let ask: typeof import("./ask");

beforeEach(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
  files = {};
  asked = [];
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    if (!url.startsWith(DATA)) return Response.json({ from: "api" });
    const file = files[url.slice(DATA.length)];
    return file ? Response.json(file) : new Response("", { status: 404 });
  });
  ask = await import("./ask");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const answer = (params: string, at = Date.now(), key = readyKey("board", params)) => {
  files[readyFile("board", params)] = { key, at, body: { from: "file" } };
};

describe("the board's questions", () => {
  it("are answered from the public file, then from memory, never asking the API", async () => {
    answer("role=sales");
    expect(await ask.askBoard("board", "role=sales")).toEqual({ from: "file" });
    expect(await ask.askBoard("board", "role=sales")).toEqual({ from: "file" });
    expect(asked).toEqual([DATA + readyFile("board", "role=sales")]);
  });

  it("go to the API when the file is missing, old or about another question", async () => {
    answer("role=data", Date.now() - 40 * 60 * 60 * 1_000);
    answer("role=legal", Date.now(), "board?role=other");
    for (const params of ["role=sales", "role=data", "role=legal"])
      expect(await ask.askBoard("board", params)).toEqual({ from: "api" });
    expect(asked).toContain("/api/board?role=sales");
  });

  it("skip the file when nothing could be written for them", async () => {
    await ask.askBoard("board", "company=acme");
    expect(asked).toEqual(["/api/board?company=acme"]);
  });

  it("read a company from its shard, and ask the API for one that isn't there", async () => {
    files[companyFile("acme")] = { at: Date.now(), companies: { acme: { slug: "acme" } } };
    expect(await ask.askCompany("acme")).toEqual({ slug: "acme" });
    expect(await ask.askCompany("other")).toEqual({ from: "api" });
  });

  it("stop when the search is dropped, without asking the API", async () => {
    const stop = new AbortController();
    vi.stubGlobal("fetch", async () => {
      stop.abort();
      throw new DOMException("Stopped", "AbortError");
    });
    await expect(ask.askBoard("board", "role=sales", stop.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});
