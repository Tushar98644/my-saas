import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companyFile, companyShard, ofRun, readyFile, readyKey } from "@/features/board/lib/ready";

const DATA = "https://data.ottosensei.com/";
const RUN = "2026-12-20/1-1";
const LATEST = `${DATA}answers.json`;
let files: Record<string, unknown> = {};
let asked: string[] = [];
let ask: typeof import("./ask");

beforeEach(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
  files = { "answers.json": { version: RUN } };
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

const fileOf = (params: string, run = RUN) => ofRun(run, readyFile("board", params));
const answer = (params: string, at = Date.now(), key = readyKey("board", params), run = RUN) => {
  files[fileOf(params, run)] = { at, answers: { [key]: { from: "file" } } };
};

describe("the board's questions", () => {
  it("are answered from the public file, never asking the API", async () => {
    answer("role=sales");
    expect(await ask.askBoard("board", "role=sales")).toEqual({ from: "file" });
    expect(asked).toEqual([LATEST, DATA + fileOf("role=sales")]);
  });

  it("go to the API when the file is missing, old or about another question", async () => {
    answer("role=data", Date.now() - 40 * 60 * 60 * 1_000);
    answer("role=legal", Date.now(), "board?role=other");
    for (const params of ["role=sales", "role=data", "role=legal"])
      expect(await ask.askBoard("board", params)).toEqual({ from: "api" });
    expect(asked).toContain("/api/board?role=sales");
  });

  it("never take another run's answers than the pointer names", async () => {
    answer("role=sales", Date.now(), undefined, "2026-12-19/1-1");
    expect(await ask.askBoard("board", "role=sales")).toEqual({ from: "api" });
  });

  it("go to the API when the newest run can't be told, and ask for it again", async () => {
    answer("role=sales");
    delete files["answers.json"];
    expect(await ask.askBoard("board", "role=sales")).toEqual({ from: "api" });
    files["answers.json"] = { version: RUN };
    answer("role=data");
    expect(await ask.askBoard("board", "role=data")).toEqual({ from: "file" });
  });

  it("skip the file when nothing could be written for them", async () => {
    await ask.askBoard("board", "company=acme&role=sales");
    expect(asked).toEqual(["/api/board?company=acme&role=sales"]);
  });

  it("open a company's page from its jobs file, without the API", async () => {
    answer("company=acme");
    expect(await ask.askBoard("board", "company=acme")).toEqual({ from: "file" });
    expect(asked).toEqual([LATEST, DATA + fileOf("company=acme")]);
    expect(fileOf("company=acme")).toMatch(/\/company-jobs\/\d+\.json$/);
  });

  const shard = (slug: string, companies: Record<string, unknown>, at = Date.now()) => {
    files[ofRun(RUN, companyFile(companyShard(slug)))] = { at, companies };
  };

  it("read a company from its shard, whatever the case of its address", async () => {
    shard("acme", { acme: { slug: "acme" } });
    expect(await ask.askCompany("Acme")).toEqual({ slug: "acme" });
    expect(asked).toEqual([LATEST, DATA + ofRun(RUN, companyFile(companyShard("acme")))]);
  });

  it("know a company its shard lacks has no jobs, without the API", async () => {
    shard("gone", {});
    shard("constructor", {});
    expect(await ask.askCompany("gone")).toBeNull();
    expect(await ask.askCompany("constructor")).toBeNull();
    expect(asked.filter((url) => url.startsWith("/api/"))).toEqual([]);
  });

  it("ask the API for a company when its shard is missing or old", async () => {
    shard("old", {}, Date.now() - 40 * 60 * 60 * 1_000);
    expect(await ask.askCompany("old")).toEqual({ from: "api" });
    expect(await ask.askCompany("missing")).toEqual({ from: "api" });
  });

  it("wait four seconds for a slow bucket, then ask the API", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
        asked.push(url);
        if (!url.startsWith(DATA)) return Promise.resolve(Response.json({ from: "api" }));
        return new Promise((_, fail) =>
          init?.signal?.addEventListener("abort", () =>
            fail(new DOMException("Stopped", "AbortError")),
          ),
        );
      });
      const answered = ask.askBoard("board", "role=sales");
      await vi.advanceTimersByTimeAsync(3_900);
      expect(asked.some((url) => url.startsWith("/api/"))).toBe(false);
      await vi.advanceTimersByTimeAsync(200);
      expect(await answered).toEqual({ from: "api" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("stop when the search is dropped, without asking the API", async () => {
    const stop = new AbortController();
    vi.stubGlobal("fetch", async (url: string) => {
      if (url === LATEST) return Response.json({ version: RUN });
      stop.abort();
      throw new DOMException("Stopped", "AbortError");
    });
    await expect(ask.askBoard("board", "role=sales", stop.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});
