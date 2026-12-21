import { afterEach, describe, expect, it, vi } from "vitest";
import data from "@/data/places/cities.json";
import type { City } from "./cities";

// A fresh copy of the module each time, so no earlier test has built its tables yet.
async function freshCities() {
  vi.resetModules();
  return import("./cities");
}

const rows = data.rows.split("\n").map((row) => {
  const [id, name, ascii, country, admin, lat, lng, pop] = row.split("|");
  return {
    id: Number(id),
    name: name || ascii || "",
    ascii: ascii ?? "",
    country: country ?? "",
    admin: admin ?? "",
    lat: Number(lat),
    lng: Number(lng),
    pop: Number(pop),
  } satisfies City;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("cities", () => {
  it("turns an id into its city without reading a single city name", async () => {
    const { cityById, cityIdsIn, cityIdsNear, citiesNamed } = await freshCities();
    const normalize = vi.spyOn(String.prototype, "normalize");

    const shanghai = cityById(1796236);
    expect(shanghai?.ascii).toBe("Shanghai");
    expect(cityIdsNear(shanghai!, 30)[0]).toBe(shanghai!.id);
    expect(cityIdsIn(shanghai!.country, shanghai!.admin)).toContain(shanghai!.id);
    expect(normalize).not.toHaveBeenCalled();

    // The first lookup by name reads them all, and hands back the very same city.
    expect(citiesNamed("shanghai")[0]).toBe(shanghai);
    expect(normalize).toHaveBeenCalled();
  });

  it("finds every city in the list by its id, and by both its names", async () => {
    const { cityById, citiesNamed, cityKey } = await freshCities();
    for (const row of rows) {
      const city = cityById(row.id);
      expect(city).toEqual(row);
      expect(citiesNamed(cityKey(row.name))).toContain(city);
      expect(citiesNamed(cityKey(row.ascii))).toContain(city);
    }
  });

  it("finds nothing for an id of zero or less, or one not in the list", async () => {
    const { cityById } = await freshCities();
    expect(cityById(0)).toBeNull();
    expect(cityById(-1796236)).toBeNull();
    expect(cityById(999_999_999)).toBeNull();
  });

  it("lists the cities of one name the most people first, whichever lookup ran first", async () => {
    const { cityById, citiesNamed, searchCities } = await freshCities();
    const [first] = searchCities("portland", 1);
    expect(cityById(first!.id)).toBe(first);

    const portlands = citiesNamed("portland");
    expect(portlands[0]).toBe(first);
    expect(portlands.map((city) => `${city.country}-${city.admin}`).slice(0, 2)).toEqual([
      "US-OR",
      "US-ME",
    ]);
    const people = portlands.map((city) => city.pop);
    expect(people).toEqual([...people].sort((a, b) => b - a));
  });

  it("finds a city by its own name and by its ASCII name", async () => {
    const { citiesNamed, searchCities } = await freshCities();
    const [zurich] = citiesNamed("zurich");
    expect(zurich?.country).toBe("CH");
    expect(searchCities("Zürich", 5)).toContain(zurich);
    expect(searchCities("zur", 50)).toContain(zurich);
    expect(citiesNamed("nowhere at all")).toEqual([]);
  });
});
