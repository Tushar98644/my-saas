import { describe, expect, it } from "vitest";
import { areaOf, areaText, namesArea, searchAreas } from "./areas";
import { cityById, cityIdsIn, cityIdsNear, cityKey, distanceKm, searchCities } from "./cities";
import { geocode } from "./geocode";

const place = (location: string, countries: string[] = []) => {
  const city = geocode(location, countries);
  return city
    ? `${city.ascii}, ${city.country}${city.country === "US" ? `-${city.admin}` : ""}`
    : null;
};

describe("geocode", () => {
  it.each([
    ["San Francisco, CA", ["US"], "San Francisco, US-CA"],
    ["New York, NY", ["US"], "New York City, US-NY"],
    ["New York, New York", ["US"], "New York City, US-NY"],
    ["NYC", [], "New York City, US-NY"],
    ["Washington, DC", ["US"], "Washington, US-DC"],
    ["Portland, OR", ["US"], "Portland, US-OR"],
    ["Portland, ME", ["US"], "Portland, US-ME"],
    ["Cambridge, MA", ["US"], "Cambridge, US-MA"],
    ["London, United Kingdom", ["GB"], "London, GB"],
    ["London, Ontario, Canada", ["CA"], "London, CA"],
    ["Toronto, ON", ["CA"], "Toronto, CA"],
    ["Hybrid · Amsterdam, Noord-Holland, Netherlands", ["NL"], "Amsterdam, NL"],
    ["Stockholm · Hybrid", ["SE"], "Stockholm, SE"],
    ["Bangalore, Karnataka, India", ["IN"], "Bengaluru, IN"],
    ["Gurgaon", ["IN"], "Gurugram, IN"],
    ["Cologne, Germany", ["DE"], "Koeln, DE"],
    ["München", ["DE"], "Munich, DE"],
    ["Frankfurt", [], "Frankfurt am Main, DE"],
    ["Zürich, Switzerland", ["CH"], "Zuerich, CH"],
    ["São Paulo, Brazil", ["BR"], "Sao Paulo, BR"],
    ["USA-CA-San Jose", ["US"], "San Jose, US-CA"],
    ["Berlin, Germany; Munich, Germany", ["DE"], "Berlin, DE"],
    ["Singapore", ["SG"], "Singapore, SG"],
    ["St. Louis, MO", ["US"], "St. Louis, US-MO"],
    ["Saint Louis, Missouri", ["US"], "St. Louis, US-MO"],
    ["Ft. Wayne, IN", ["US"], "Fort Wayne, US-IN"],
    ["Bangkok based", ["TH"], "Bangkok, TH"],
    ["United States > Madison : 1 Exact Lane", ["US"], "Madison, US-WI"],
    ["HK - Hong Kong SAR", ["HK"], "Hong Kong, HK"],
  ])("%s", (location, countries, expected) => {
    expect(place(location, countries)).toBe(expected);
  });

  it.each([
    "",
    "Remote",
    "Remote - US",
    "United States",
    "California",
    "Washington",
    "2 Locations",
    "Anywhere in the world",
    "EMEA",
  ])("finds no city in %j", (location) => {
    expect(place(location, [])).toBeNull();
  });

  it("keeps to the countries the post names", () => {
    expect(place("Victoria", ["AU"])).toBeNull();
    expect(place("Paris", ["US"])).toMatch(/^Paris, US/);
  });
});

describe("cities", () => {
  it("reads names alike with or without accents", () => {
    expect(cityKey("Zürich")).toBe("zurich");
    expect(cityKey("Saint-Étienne")).toBe("st etienne");
  });

  it("finds cities near a point, nearest first", () => {
    const sf = geocode("San Francisco, CA", ["US"])!;
    const ids = cityIdsNear(sf, 25);
    expect(ids[0]).toBe(sf.id);
    const oakland = geocode("Oakland, CA", ["US"])!;
    expect(ids).toContain(oakland.id);
    expect(ids).not.toContain(geocode("San Jose, CA", ["US"])!.id);
    expect(distanceKm(sf, oakland)).toBeLessThan(25);
  });

  it("searches by the start of a name, the biggest first", () => {
    const [first] = searchCities("lond", 5);
    expect(first?.ascii).toBe("London");
    expect(first?.country).toBe("GB");
    expect(searchCities("l", 5)).toEqual([]);
    expect(cityById(first!.id)).toEqual(first);
  });

  it("finds a state by its name and every city in it", () => {
    const [karnataka] = searchAreas("karna", 3);
    expect(karnataka).toEqual({ country: "IN", admin: "19", name: "Karnataka" });
    expect(areaOf("US", "CA")?.name).toBe("California");
    const bengaluru = geocode("Bengaluru, India", ["IN"])!;
    expect(cityIdsIn("IN", "19")).toContain(bengaluru.id);
    expect(cityIdsIn("IN", "19")).not.toContain(geocode("Mumbai, India", ["IN"])!.id);
    expect(searchAreas("c", 3)).toEqual([]);
  });

  it("finds a state by its short form or its local name, the short form first", () => {
    const first = (query: string) => searchAreas(query, 3)[0]?.name;
    expect(first("tx")).toBe("Texas");
    expect(first("TX")).toBe("Texas");
    expect(first("ca")).toBe("California");
    expect(first("nsw")).toBe("New South Wales");
    expect(first("on")).toBe("Ontario");
    expect(first("bayern")).toBe("Bavaria");
    expect(first("baviere")).toBe("Bavaria");
    expect(first("cataluna")).toBe("Catalonia");
    expect(first("kalifornien")).toBe("California");
  });

  it("reads a location that names a state but no city", () => {
    const california = namesArea(areaText("US", "CA")!);
    const us = (location: string) => california({ location, places: "US" });
    expect(us("Remote - California")).toBe(true);
    expect(us("California, United States")).toBe(true);
    expect(us("Remote, CA")).toBe(true);
    expect(us("US-CA-Remote")).toBe(true);
    expect(us("Remote - US")).toBe(false);
    expect(us("Remote, Canada")).toBe(false);
    expect(california({ location: "Remote, CA", places: "CA" })).toBe(false);
    const oregon = namesArea(areaText("US", "OR")!);
    expect(oregon({ location: "Remote OR Hybrid", places: "US" })).toBe(false);
    expect(oregon({ location: "Remote - OR", places: "US" })).toBe(true);
    const bavaria = namesArea(areaText("DE", "02")!);
    expect(bavaria({ location: "Remote - Bayern", places: "DE" })).toBe(true);
    expect(bavaria({ location: "Bavaria, Germany", places: "DE" })).toBe(true);
    expect(areaText("XX", "01")).toBeNull();
  });
});
