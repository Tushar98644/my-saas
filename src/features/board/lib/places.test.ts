import { describe, expect, it } from "vitest";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { cityOfSlug, citySlug } from "./places";
import { parsePlacesQuery } from "./query";

const LONDON = 2643743;
const LONDON_CANADA = 6058560;
const PORTLAND_MAINE = 4975802;

describe("a city's address", () => {
  it("is its name, and names its state or country when a larger city has the name", () => {
    expect(citySlug(cityById(LONDON)!)).toBe("london");
    expect(citySlug(cityById(LONDON_CANADA)!)).toBe("london-ca");
    expect(citySlug(cityById(PORTLAND_MAINE)!)).toBe("portland-me");
  });

  it.each([LONDON, LONDON_CANADA, PORTLAND_MAINE, 5128581, 3448439, 2657896])(
    "reads back to the same city (%i)",
    (id) => {
      expect(cityOfSlug(citySlug(cityById(id)!))?.id).toBe(id);
    },
  );

  it("is nothing for a place there is no city of", () => {
    expect(cityOfSlug("not-a-city-at-all")).toBeNull();
    expect(cityOfSlug("")).toBeNull();
  });
});

describe("the map's parameters", () => {
  const parse = (search: string) => parsePlacesQuery(new URLSearchParams(search));

  it("are the board's filters, in one order", () => {
    const parsed = parse("startup=1&q=Nurse&country=gb,de&posted=7d");
    expect(parsed.ok && parsed.canonical).toBe("country=DE%2CGB&posted=7d&q=nurse&startup=1");
  });

  it("refuse a value the board doesn't know", () => {
    expect(parse("level=wizard").ok).toBe(false);
  });
});
