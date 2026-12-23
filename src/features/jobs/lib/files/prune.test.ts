import { describe, expect, it } from "vitest";
import { pruneRuns, runBefore, runOfKey, runsInUse } from "./prune";

describe("pruning old job file runs", () => {
  it("reads a file's run from its key", () => {
    expect(runOfKey("v/2026-12-20/123-1/cards/b1.bin")).toBe("2026-12-20/123-1");
    expect(runOfKey("v/2026-12-20/123-1")).toBeNull();
    expect(runOfKey("pages/company/en/acme.html")).toBeNull();
    expect(runOfKey("latest.json")).toBeNull();
    expect(runOfKey("v/collect/123-1/collector-1.jsonl.gz")).toBeNull();
  });

  it("tells a run from one still being written after it", () => {
    expect(runBefore("2026-12-19/900-1", "2026-12-20/1000-1")).toBe(true);
    expect(runBefore("2026-12-20/900-1", "2026-12-20/1000-1")).toBe(true);
    expect(runBefore("2026-12-20/1000-2", "2026-12-20/1000-1")).toBe(false);
    expect(runBefore("2026-12-21/1001-1", "2026-12-20/1000-1")).toBe(false);
  });

  it("deletes every run but the live one and the answers of before, and nothing else", async () => {
    const files = new Map<string, number>([
      ["v/2026-12-19/1-1/scan.br", 10],
      ["v/2026-12-20/2-1/scan.br", 20],
      ["v/2026-12-20/2-1/cards/b0.bin", 5],
      ["v/2026-12-20/3-1/scan.br", 30],
      ["v/2026-12-20/4-1/scan.br", 7],
      ["answers/board/1.json", 3],
      ["answers.json", 1],
      ["latest.json", 1],
      ["pages/company/en/acme.html", 2],
      ["v/collect/2-1/collector-1.jsonl.gz", 9],
    ]);
    const store = {
      list: async (prefix: string) =>
        [...files].filter(([key]) => key.startsWith(prefix)).map(([key, size]) => ({ key, size })),
      delete: async (key: string) => void files.delete(key),
    };
    const gone = await pruneRuns(store, (run) => run !== "2026-12-20/3-1", 2);
    expect(gone).toEqual({
      files: 5,
      bytes: 45,
      runs: ["2026-12-19/1-1", "2026-12-20/2-1", "2026-12-20/4-1"],
    });
    expect([...files.keys()].sort()).toEqual([
      "answers.json",
      "latest.json",
      "pages/company/en/acme.html",
      "v/2026-12-20/3-1/scan.br",
      "v/collect/2-1/collector-1.jsonl.gz",
    ]);
  });

  it("keeps the run the ready answers are of, and deletes nothing when a pointer can't be read", async () => {
    const client = (files: Record<string, string>) => ({
      get: async (_bucket: string, key: string) => {
        if (files[key] === "down") throw new Error("timed out");
        return files[key] ? Buffer.from(files[key]) : null;
      },
    });
    const live = JSON.stringify({ version: "2026-12-22/3-1", at: 1 });
    const used = await runsInUse(
      client({
        "latest.json": live,
        "answers.json": JSON.stringify({ version: "2026-12-21/2-1" }),
      }),
    );
    // What tells the daily run that the live run still needs its answers (ready-answers.ts --missing).
    expect([used!.live.version, used!.answers]).toEqual(["2026-12-22/3-1", "2026-12-21/2-1"]);
    expect(["2026-12-20/1-1", "2026-12-21/2-1", "2026-12-22/3-1"].map(used!.uses)).toEqual([
      false,
      true,
      true,
    ]);
    expect(await runsInUse(client({ "latest.json": live, "answers.json": "down" }))).toBeNull();
    expect(await runsInUse(client({}))).toBeNull();
  });
});
