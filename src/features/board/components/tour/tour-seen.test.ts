import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markTourSeen, welcomesNow } from "./tour-seen";

const stored = new Map<string, string>();
const storage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => void stored.set(key, value),
};

beforeEach(() => {
  stored.clear();
  vi.stubGlobal("window", { localStorage: storage });
});
afterEach(() => vi.unstubAllGlobals());

describe("Otto's welcome", () => {
  it("shows on the first visit and never again in that browser", () => {
    expect(welcomesNow("")).toBe(true);
    markTourSeen();
    expect(welcomesNow("")).toBe(false);
  });

  it("still shows to someone from an ad or a post, whose address only says where they came from", () => {
    expect(welcomesNow("?utm_source=x&ref=friend")).toBe(true);
  });

  it.each(["?job=abc", "?q=nurse", "?where=berlin", "?saved=1", "?pro=1"])(
    "stays out of the way of %s",
    (search) => expect(welcomesNow(search)).toBe(false),
  );

  it("stays quiet where nothing can be remembered", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("window", { localStorage: { getItem: blocked, setItem: blocked } });
    expect(() => markTourSeen()).not.toThrow();
    expect(welcomesNow("")).toBe(false);
  });
});
