import { afterEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { boardData, type BoardData } from "./data";
import { qRowsFor } from "./postings";

const started: string[] = [];
const gate = vi.hoisted(() => ({ open: () => {}, wait: Promise.resolve() }));
vi.mock("@/features/companies/lib/facts/logos", () => ({
  loadLogos: async () => {
    started.push("logos");
    await gate.wait;
  },
}));
vi.mock("@/features/jobs/lib/files/company-pages", () => ({
  loadCompanyPages: async () => {
    started.push("pages");
    await gate.wait;
  },
}));
vi.mock("@/features/jobs/lib/files/read", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  newestFiles: async () => {
    started.push("jobs");
    await gate.wait;
    return { version: "1", read: async () => null };
  },
  jobFiles: async () => ({ version: "1", meta: { at: 1, visa: [] }, boards: new Map() }),
}));

afterEach(() => vi.unstubAllEnvs());

describe("a cold server's reads", () => {
  it("asks for the jobs, the logos and the company pages at once", async () => {
    vi.stubEnv("JOBS_FROM_FILES", "1");
    gate.wait = new Promise((resolve) => (gate.open = resolve));
    const data = boardData({} as Db);
    await vi.waitFor(() => expect([...started].sort()).toEqual(["jobs", "logos", "pages"]));
    gate.open();
    expect((await data).version).toBe("files:1");
  });

  it("asks for every word of a search at once, and keeps the jobs that have them all", async () => {
    const docs: Record<string, number[]> = { senior: [0, 1, 3], nurse: [1, 2, 3], berlin: [1, 3] };
    const packed = (list: number[]) =>
      Uint8Array.from(list, (doc, i) => doc - (list[i - 1] ?? -1) - 1);
    const asked: string[] = [];
    let answer = () => {};
    const answered = new Promise<void>((resolve) => (answer = resolve));
    const data = {
      version: "words",
      scan: { n: 4 },
      docRows: async () => Int32Array.of(0, 1, 2, 3),
      postings: async (word: string) => {
        asked.push(word);
        await answered;
        return docs[word] ? [packed(docs[word])] : [];
      },
    } as unknown as BoardData;
    const rows = qRowsFor(data, "senior nurse berlin");
    await vi.waitFor(() => expect(asked).toEqual(["senior", "nurse", "berlin"]));
    answer();
    expect([...(await rows)!]).toEqual([0, 1, 0, 1]);
    expect([...(await qRowsFor(data, "senior plumber"))!]).toEqual([0, 0, 0, 0]);
    expect(await qRowsFor(data, "")).toBeNull();
  });
});
