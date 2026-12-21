import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS } from "@/features/jobs/lib/feed/types";
import {
  CLEARED,
  filterChips,
  memoryFilters,
  NO_MEMORY,
  NO_PLACE,
  parseFilterMemory,
  POINT_KM,
  searchedOrNarrowed,
} from "./filter-memory";

describe("parseFilterMemory", () => {
  it("keeps a search, a posting window, the eligibility switch and the picked resume", () => {
    expect(
      parseFilterMemory({ q: " design ", postedWithin: 7, eligibleOnly: true, resumeId: "cv-1" }),
    ).toEqual({ ...NO_MEMORY, q: "design", postedWithin: 7, eligibleOnly: true, resumeId: "cv-1" });
  });

  it("keeps a work mode, hiring now and a city with its distance, never a point", () => {
    const city = { id: 2950159, name: "Berlin", country: "DE", admin: "16" };
    expect(
      parseFilterMemory({
        workMode: "hybrid",
        hiring: true,
        nearCity: city,
        nearKm: 50,
        lat: 52.5,
        lng: 13.4,
      }),
    ).toEqual({ ...NO_MEMORY, workMode: "hybrid", hiring: true, nearCity: city, nearKm: 50 });
    expect(parseFilterMemory({ startup: true })).toEqual({ ...NO_MEMORY, startup: true });
    expect(
      parseFilterMemory({ workMode: "space", nearCity: { id: -1, name: "X" }, nearKm: 7 }),
    ).toEqual(NO_MEMORY);
  });

  it("keeps a state, a city with no distance, and never both a city and a state", () => {
    const area = { country: "US", admin: "CA", name: "California" };
    const city = { id: 5391959, name: "San Francisco", country: "US", admin: "CA" };
    expect(parseFilterMemory({ area })).toEqual({ ...NO_MEMORY, area });
    expect(parseFilterMemory({ nearCity: city, nearKm: null })).toEqual({
      ...NO_MEMORY,
      nearCity: city,
    });
    expect(parseFilterMemory({ nearCity: city, area }).area).toBeNull();
    expect(parseFilterMemory({ area: { country: "usa", admin: "CA", name: "X" } }).area).toBeNull();
  });

  it("keeps a picked country and the Looking for place a pick moved, to put it back later", () => {
    expect(parseFilterMemory({ country: "DE", moved: { from: "c:IN", to: "c:DE" } })).toEqual({
      ...NO_MEMORY,
      country: "DE",
      moved: { from: "c:IN", to: "c:DE" },
    });
    // From the work profile's place, which is none saved.
    expect(parseFilterMemory({ moved: { from: null, to: "g:eu" } }).moved).toEqual({
      from: null,
      to: "g:eu",
    });
    expect(parseFilterMemory({ country: "germany" }).country).toBeNull();
    for (const moved of [{ from: "c:IN" }, { from: "mars", to: "c:US" }, { to: "g:moon" }, "c:US"])
      expect(parseFilterMemory({ moved }).moved).toBeNull();
  });

  it("drops anything stored badly, so a broken entry opens the defaults", () => {
    for (const raw of [null, "x", 3, [], {}]) expect(parseFilterMemory(raw)).toEqual(NO_MEMORY);
    expect(
      parseFilterMemory({ q: 5, postedWithin: 14, eligibleOnly: "yes", resumeId: "" }),
    ).toEqual(NO_MEMORY);
    expect(parseFilterMemory({ resumeId: "x".repeat(65) }).resumeId).toBeNull();
    expect(parseFilterMemory({ q: "a".repeat(150) }).q).toHaveLength(100);
  });
});

describe("memoryFilters", () => {
  const memory = { ...NO_MEMORY, q: "react", postedWithin: 30, eligibleOnly: true } as const;

  it("never narrows by role, level or place: the Looking for line does that", () => {
    const filters = memoryFilters(
      { ...memory, ...({ role: "design", level: "senior", place: "Berlin" } as object) },
      { remote: true, profileReady: true },
    );
    expect(filters).toEqual({
      ...DEFAULT_FILTERS,
      q: "react",
      postedWithin: 30,
      eligibleOnly: true,
      remote: true,
    });
  });

  it("asks for jobs near a remembered city, or near the page's own rounded point", () => {
    const city = { id: 2950159, name: "Berlin", country: "DE", admin: "16" };
    const near = { ...memory, nearCity: city, nearKm: 10 as const };
    expect(memoryFilters(near, { remote: false, profileReady: true }).near).toEqual({
      city: city.id,
      lat: null,
      lng: null,
      km: 10,
    });
    expect(
      memoryFilters(near, {
        remote: false,
        profileReady: true,
        point: { lat: 52.520_08, lng: 13.404_95 },
      }).near,
    ).toEqual({ city: null, lat: 52.52, lng: 13.4, km: 10 });
    expect(
      memoryFilters(
        { ...memory, nearKm: null },
        { remote: false, profileReady: true, point: { lat: 52.5, lng: 13.4 } },
      ).near?.km,
    ).toBe(POINT_KM);
    expect(
      memoryFilters({ ...memory, workMode: "onsite" }, { remote: true, profileReady: true })
        .workMode,
    ).toBeNull();
  });

  it("asks for a city's own jobs when no distance is picked, and for a state on its own", () => {
    const city = { id: 2950159, name: "Berlin", country: "DE", admin: "16" };
    const area = { country: "DE", admin: "02", name: "Bavaria" };
    expect(
      memoryFilters({ ...memory, nearCity: city }, { remote: false, profileReady: true }).near,
    ).toEqual({ city: city.id, lat: null, lng: null, km: null });
    const inState = memoryFilters({ ...memory, area }, { remote: false, profileReady: true });
    expect(inState.area).toEqual({ country: "DE", admin: "02" });
    expect(inState.near).toBeNull();
  });

  it("asks for jobs you can take only once there's a work profile to check them against", () => {
    expect(memoryFilters(memory, { remote: false, profileReady: false }).eligibleOnly).toBe(false);
  });
});

describe("filter chips", () => {
  it("shows one chip per filter, not the search box or remote, which the Looking for line shows", () => {
    expect(filterChips(DEFAULT_FILTERS)).toEqual([]);
    expect(filterChips({ ...DEFAULT_FILTERS, q: "react", remote: true })).toEqual([]);
    expect(
      filterChips({
        ...DEFAULT_FILTERS,
        postedWithin: 7,
        workMode: "onsite",
        eligibleOnly: true,
      }).map((chip) => chip.id),
    ).toEqual(["mode", "posted", "eligible"]);
  });

  it("clears a place and its distance apart, and near me in one go", () => {
    const city = { city: 2950159, lat: null, lng: null };
    const place = { id: "place", clear: NO_PLACE, place: true };
    expect(filterChips({ ...DEFAULT_FILTERS, near: { ...city, km: null } })).toEqual([place]);
    expect(filterChips({ ...DEFAULT_FILTERS, near: { ...city, km: 25 } })).toEqual([
      place,
      { id: "distance", clear: { nearKm: null } },
    ]);
    expect(
      filterChips({ ...DEFAULT_FILTERS, near: { city: null, lat: 52.5, lng: 13.4, km: 25 } }),
    ).toEqual([{ id: "nearMe", clear: NO_PLACE, place: true }]);
    expect(
      filterChips({ ...DEFAULT_FILTERS, area: { country: "DE", admin: "02" }, hiring: true }),
    ).toEqual([place, { id: "hiring", clear: { hiring: false } }]);
    expect(filterChips({ ...DEFAULT_FILTERS, startup: true })).toEqual([
      { id: "startup", clear: { startup: false } },
    ]);
  });

  it("shows a picked country as its own chip, unless a city or state is picked in it", () => {
    expect(filterChips(DEFAULT_FILTERS, "DE")).toEqual([
      { id: "country", clear: NO_PLACE, place: true },
    ]);
    expect(
      filterChips({ ...DEFAULT_FILTERS, area: { country: "DE", admin: "02" } }, "DE").map(
        (chip) => chip.id,
      ),
    ).toEqual(["place"]);
  });

  it("calls a list narrowed by a search or a filter, but not by remote, which you chose above", () => {
    expect(searchedOrNarrowed({ ...DEFAULT_FILTERS, remote: true })).toBe(false);
    expect(searchedOrNarrowed({ ...DEFAULT_FILTERS, q: "react" })).toBe(true);
    expect(searchedOrNarrowed({ ...DEFAULT_FILTERS, postedWithin: 7 })).toBe(true);
    expect(searchedOrNarrowed({ ...DEFAULT_FILTERS, eligibleOnly: true })).toBe(true);
    expect(searchedOrNarrowed({ ...DEFAULT_FILTERS, area: { country: "US", admin: "CA" } })).toBe(
      true,
    );
    expect(
      searchedOrNarrowed(
        memoryFilters({ ...NO_MEMORY, ...CLEARED }, { remote: true, profileReady: true }),
      ),
    ).toBe(false);
  });
});
