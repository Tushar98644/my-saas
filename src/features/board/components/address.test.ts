import { afterEach, describe, expect, it, vi } from "vitest";
import { parseBoardQuery } from "@/features/board/lib/query";
import { REGIONS as ALL_REGIONS } from "@/features/jobs/lib/files/regions";
import {
  jobFromAddress,
  POSTED,
  queryFromAddress,
  REGIONS,
  setJobInAddress,
  setSearchInAddress,
  takeFromAddress,
  WORKPLACES,
} from "./address";
import { EMPTY_QUERY, queryParams } from "./types";

describe("a search read from the address", () => {
  it("is the search that wrote it", () => {
    const search =
      "country=DE%2CFR&level=mid%2Csenior&page=3&pay=1&posted=7d&q=nurse&region=europe&role=healthcare&sort=pay&startup=1&type=contract&visa=1&where=berlin&workplace=hybrid%2Cremote";
    expect(queryParams(queryFromAddress(search))).toBe(search);
  });

  it("leaves out what the API would refuse, so a bad link still shows jobs", () => {
    const query = queryFromAddress(
      `q=${"a".repeat(300)}&posted=yesterday&level=boss,senior&workplace=moon&region=mars&role=wizard&country=xx1,de&page=-4&sort=random`,
    );
    expect(query).toMatchObject({
      posted: "any",
      level: ["senior"],
      workplace: [],
      country: ["DE"],
    });
    expect(query).toMatchObject({ region: [], role: [], page: 1, sort: "new" });
    expect(parseBoardQuery(new URLSearchParams(queryParams(query))).ok).toBe(true);
  });

  it("knows every choice the API knows", () => {
    expect([...REGIONS].sort()).toEqual([...ALL_REGIONS].sort());
    for (const posted of POSTED)
      expect(parseBoardQuery(new URLSearchParams({ posted })).ok, posted).toBe(true);
    for (const workplace of WORKPLACES)
      expect(parseBoardQuery(new URLSearchParams({ workplace })).ok, workplace).toBe(true);
  });
});

describe("what the board writes into the address", () => {
  const history: { how: string; url: string }[] = [];
  const at = (href: string) => {
    history.length = 0;
    const location = { href, search: new URL(href).search };
    const go = (how: string) => (_: unknown, __: string, url: URL | string) => {
      location.href = String(url);
      location.search = new URL(location.href).search;
      history.push({ how, url: location.href });
    };
    vi.stubGlobal("window", {
      location,
      history: { state: null, pushState: go("push"), replaceState: go("replace") },
    });
  };
  afterEach(() => vi.unstubAllGlobals());

  it("opens a job in a step of its own and takes it out again, with the search kept", () => {
    at("https://x.test/?q=nurse");
    setJobInAddress("abc", true);
    expect(jobFromAddress()).toBe("abc");
    setJobInAddress(null);
    expect(history).toEqual([
      { how: "push", url: "https://x.test/?q=nurse&job=abc" },
      { how: "replace", url: "https://x.test/?q=nurse" },
    ]);
  });

  it("reads a mark once and leaves the rest", () => {
    at("https://x.test/?q=nurse&alert=1");
    expect(takeFromAddress("alert")).toBe("1");
    expect(takeFromAddress("alert")).toBeNull();
    expect(history).toEqual([{ how: "replace", url: "https://x.test/?q=nurse" }]);
  });

  it("writes a search over the one before, and leaves what isn't the search's", () => {
    at("https://x.test/?q=nurse&utm_source=mail");
    setSearchInAddress({ ...EMPTY_QUERY, q: "driver" });
    setSearchInAddress({ ...EMPTY_QUERY, q: "driver" });
    expect(history).toEqual([{ how: "replace", url: "https://x.test/?q=driver&utm_source=mail" }]);
  });
});
