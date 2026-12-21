import {
  DEFAULT_FILTERS,
  NEAR_KM,
  PLACE_GROUPS,
  WORK_MODES,
  type AreaOption,
  type CityOption,
  type JobFilters,
  type NearKm,
  type PlaceChoice,
  type WorkMode,
} from "@/features/jobs/lib/feed/types";

export type FilterMemory = {
  q: string;
  postedWithin: JobFilters["postedWithin"];
  eligibleOnly: boolean;
  resumeId: string | null;
  workMode: WorkMode | null;
  hiring: boolean;
  startup: boolean;
  // A city or a state is kept; the person's own location never is (it lives in the page while it's open).
  nearCity: CityOption | null;
  area: AreaOption | null;
  // How far from the city or from the person; none keeps the city's own jobs.
  nearKm: NearKm | null;
  // A country picked in the Location box; the request reads it from the Looking for line's place.
  country: string | null;
  // The Looking for place before a picked place moved it (null: the work profile's), put back when that place goes.
  moved: PlaceMove | null;
};

export type PlaceMove = { from: PlaceChoice | null; to: PlaceChoice };

// "Near me" always measures a distance; this is it until the person picks another.
export const POINT_KM: NearKm = 25;

export const NO_MEMORY: FilterMemory = {
  q: "",
  postedWithin: null,
  eligibleOnly: false,
  resumeId: null,
  workMode: null,
  hiring: false,
  startup: false,
  nearCity: null,
  area: null,
  nearKm: null,
  country: null,
  moved: null,
};

// Kept in step with JobFiltersSchema's longest search.
const QUERY_CHARS = 100;
const ID_CHARS = 64;
const NAME_CHARS = 200;

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max ? value : null;

function cityOf(raw: unknown): CityOption | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = value.id;
  const name = text(value.name, NAME_CHARS);
  const country = text(value.country, 2);
  const admin = text(value.admin, 20);
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return null;
  return name && country !== null && admin !== null ? { id, name, country, admin } : null;
}

function areaOf(raw: unknown): AreaOption | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const name = text(value.name, NAME_CHARS);
  const country = text(value.country, 2);
  const admin = text(value.admin, 20);
  return name && country && /^[A-Z]{2}$/.test(country) && admin && /^[A-Za-z0-9]+$/.test(admin)
    ? { country, admin, name }
    : null;
}

const COUNTRY = /^[A-Z]{2}$/;

function placeOf(raw: unknown): PlaceChoice | null {
  if (typeof raw !== "string") return null;
  if (raw === "anywhere") return raw;
  if (raw.startsWith("c:") && COUNTRY.test(raw.slice(2))) return raw as PlaceChoice;
  return raw.startsWith("g:") && (PLACE_GROUPS as readonly string[]).includes(raw.slice(2))
    ? (raw as PlaceChoice)
    : null;
}

function moveOf(raw: unknown): PlaceMove | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const to = placeOf(value.to);
  const from = value.from === null ? null : placeOf(value.from);
  return to && (from !== null || value.from === null) ? { from, to } : null;
}

export function parseFilterMemory(raw: unknown): FilterMemory {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return NO_MEMORY;
  const value = raw as Record<string, unknown>;
  const resumeId = value.resumeId;
  const nearCity = cityOf(value.nearCity);
  return {
    q: typeof value.q === "string" ? value.q.trim().slice(0, QUERY_CHARS) : "",
    postedWithin: value.postedWithin === 7 || value.postedWithin === 30 ? value.postedWithin : null,
    eligibleOnly: value.eligibleOnly === true,
    resumeId:
      typeof resumeId === "string" && resumeId.length > 0 && resumeId.length <= ID_CHARS
        ? resumeId
        : null,
    workMode: (WORK_MODES as readonly unknown[]).includes(value.workMode)
      ? (value.workMode as WorkMode)
      : null,
    hiring: value.hiring === true,
    startup: value.startup === true,
    nearCity,
    area: nearCity ? null : areaOf(value.area),
    nearKm: (NEAR_KM as readonly unknown[]).includes(value.nearKm)
      ? (value.nearKm as NearKm)
      : null,
    country:
      typeof value.country === "string" && COUNTRY.test(value.country) ? value.country : null,
    moved: moveOf(value.moved),
  };
}

export type Point = { lat: number; lng: number };

// About 1 km: all a nearby search needs, and all that leaves the browser.
export const roundPoint = (point: Point): Point => ({
  lat: Math.round(point.lat * 100) / 100,
  lng: Math.round(point.lng * 100) / 100,
});

// Role, level and country come from the Looking for line, so the request never narrows by them.
export function memoryFilters(
  memory: FilterMemory,
  {
    remote,
    profileReady,
    point = null,
  }: { remote: boolean; profileReady: boolean; point?: Point | null },
): JobFilters {
  const near = point
    ? { city: null, ...roundPoint(point), km: memory.nearKm ?? POINT_KM }
    : memory.nearCity
      ? { city: memory.nearCity.id, lat: null, lng: null, km: memory.nearKm }
      : null;
  const area =
    !near && memory.area ? { country: memory.area.country, admin: memory.area.admin } : null;
  return {
    ...DEFAULT_FILTERS,
    q: memory.q,
    postedWithin: memory.postedWithin,
    eligibleOnly: profileReady && memory.eligibleOnly,
    remote,
    workMode: remote ? null : memory.workMode,
    hiring: memory.hiring,
    startup: memory.startup,
    near,
    area,
  };
}

export function searchedOrNarrowed(filters: JobFilters): boolean {
  return (
    filters.q !== "" ||
    filters.postedWithin !== null ||
    filters.eligibleOnly ||
    filters.workMode !== null ||
    filters.hiring ||
    filters.startup ||
    filters.near !== null ||
    filters.area !== null
  );
}

// One removable chip per filter that narrows the list; remote-only shows in the Looking for line instead.
export type FilterChipId =
  | "place"
  | "country"
  | "distance"
  | "nearMe"
  | "mode"
  | "posted"
  | "hiring"
  | "startup"
  | "eligible";
// A place chip's ✕ clears the place and puts back the Looking for place it moved (jobs-page.tsx).
export type FilterChip = { id: FilterChipId; clear: Partial<FilterMemory>; place?: true };

export const NO_PLACE = { nearCity: null, area: null, country: null, nearKm: null } as const;

// `country` is a country picked in the Location box while it's still the Looking for place.
export function filterChips(filters: JobFilters, country: string | null = null): FilterChip[] {
  const chips: FilterChip[] = [];
  const near = filters.near;
  if (near && near.city === null) chips.push({ id: "nearMe", clear: NO_PLACE, place: true });
  else if (near) {
    chips.push({ id: "place", clear: NO_PLACE, place: true });
    if (near.km !== null) chips.push({ id: "distance", clear: { nearKm: null } });
  } else if (filters.area) chips.push({ id: "place", clear: NO_PLACE, place: true });
  else if (country) chips.push({ id: "country", clear: NO_PLACE, place: true });
  if (filters.workMode) chips.push({ id: "mode", clear: { workMode: null } });
  if (filters.postedWithin !== null) chips.push({ id: "posted", clear: { postedWithin: null } });
  if (filters.hiring) chips.push({ id: "hiring", clear: { hiring: false } });
  if (filters.startup) chips.push({ id: "startup", clear: { startup: false } });
  if (filters.eligibleOnly) chips.push({ id: "eligible", clear: { eligibleOnly: false } });
  return chips;
}

export const CLEARED: Omit<FilterMemory, "resumeId"> = {
  q: "",
  postedWithin: null,
  eligibleOnly: false,
  workMode: null,
  hiring: false,
  startup: false,
  nearCity: null,
  area: null,
  nearKm: null,
  country: null,
  moved: null,
};
