import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { safeNextPath } from "@/features/account/components/next-path";
import type { LookingForChoice } from "@/features/jobs/lib/feed/types";
import { alertReturn, alertRole, isAlertReturn, keepAlert, takeAlert } from "./alert-choice";

const saved = { title: "Data Scientist", family: "data" as const, occupation: "15-2051.00" };

describe("the role a job alert saves", () => {
  it("takes the typed words as they are, trimmed to the server's limit", () => {
    expect(alertRole("  data   analyst ", null)).toEqual({
      title: "data analyst",
      family: null,
      occupation: null,
    });
    expect(alertRole("x".repeat(200), null)?.title).toHaveLength(80);
  });

  it("keeps the saved role while its name is unchanged", () => {
    expect(alertRole("data scientist", saved)).toBe(saved);
    expect(alertRole("data analyst", saved)?.occupation).toBeNull();
  });

  it("has no role for an empty box, except a saved kind of work", () => {
    expect(alertRole("  ", saved)).toBeNull();
    const kind = { title: "", family: "data" as const, occupation: null };
    expect(alertRole("", kind)).toBe(kind);
  });
});

describe("an alert waiting for sign-in", () => {
  const choice: LookingForChoice = { role: saved, level: "mid", place: "c:GB", remote: false };
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is read once, within the hour", () => {
    keepAlert(choice, 1_000);
    expect(takeAlert(2_000)).toEqual(choice);
    expect(takeAlert(2_000)).toBeNull();
    keepAlert(choice, 1_000);
    expect(takeAlert(1_000 + 61 * 60_000)).toBeNull();
  });

  it("ignores anything that is not a kept choice", () => {
    window.localStorage.setItem("board-alert", "{");
    expect(takeAlert()).toBeNull();
    window.localStorage.setItem("board-alert", JSON.stringify({ at: Date.now(), choice: {} }));
    expect(takeAlert()).toBeNull();
  });

  it("comes back to the search, by an address the sign-in form accepts", () => {
    const next = alertReturn("https://x.test/?q=data+analyst&where=london");
    expect(next).toBe("/?q=data+analyst&where=london&alert=1");
    expect(isAlertReturn(next)).toBe(true);
    const long = alertReturn(`https://x.test/?q=${"%E6%97%A5".repeat(100)}`);
    expect(safeNextPath(long)).toBe("/?alert=1");
    expect(isAlertReturn("/?q=nurse")).toBe(false);
    expect(isAlertReturn(undefined)).toBe(false);
  });
});
