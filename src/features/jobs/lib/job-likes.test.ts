import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JOB_LIKES_KEY, keepLikes, readLikes } from "./job-likes";

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe("liked parts of a job, kept in this browser", () => {
  let storage: Storage;
  beforeEach(() => {
    storage = memoryStorage();
    vi.stubGlobal("window", { localStorage: storage, sessionStorage: memoryStorage() });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each job's likes by its link, and forgets a job whose likes are all taken back", () => {
    keepLikes("https://a.example/1", [{ kind: "company", text: "Acme" }]);
    keepLikes("https://a.example/2", [{ kind: "place", text: "Remote" }]);
    expect(readLikes("https://a.example/1")).toEqual([{ kind: "company", text: "Acme" }]);
    expect(readLikes(undefined)).toEqual([]);
    keepLikes("https://a.example/1", []);
    expect(readLikes("https://a.example/1")).toEqual([]);
    expect(Object.keys(JSON.parse(storage.getItem(JOB_LIKES_KEY) ?? "{}"))).toEqual([
      "https://a.example/2",
    ]);
  });

  it("keeps the last 100 jobs, and reads nothing from a broken or tampered store", () => {
    for (let i = 0; i < 105; i++)
      keepLikes(`https://a.example/${i}`, [{ kind: "role", text: "X" }]);
    const kept = Object.keys(JSON.parse(storage.getItem(JOB_LIKES_KEY) ?? "{}"));
    expect(kept).toHaveLength(100);
    expect(kept[0]).toBe("https://a.example/5");
    storage.setItem(JOB_LIKES_KEY, JSON.stringify({ x: [{ kind: "salary", text: "1M" }] }));
    expect(readLikes("x")).toEqual([]);
    storage.setItem(JOB_LIKES_KEY, "{");
    expect(readLikes("x")).toEqual([]);
  });
});
