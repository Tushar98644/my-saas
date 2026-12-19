import { describe, expect, it } from "vitest";
import { parseBoardQuery } from "@/lib/board/query";
import { REGIONS as ALL_REGIONS } from "@/lib/job-files/regions";
import { POSTED, queryFromAddress, REGIONS, WORKPLACES } from "./address";
import { queryParams } from "./types";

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
