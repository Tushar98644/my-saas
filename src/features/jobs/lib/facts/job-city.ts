import { geocode } from "@/features/jobs/lib/geo/geocode";

const cache = new Map<string, number>();
const CACHE_MAX = 20_000;

// Regions, not cities: "Remote · Asia" is no town called Asia in the Philippines.
const REGION_NAMES = new Set(
  (
    "asia|europe|africa|oceania|america|americas|north america|south america|latin america|central america|" +
    "caribbean|middle east|emea|apac|apj|amer|latam|noram|nordics|dach|benelux|scandinavia|balkans|gulf|eu|" +
    "asia pacific|asia-pacific|east asia|southeast asia|south asia|western europe|eastern europe|central europe|" +
    "worldwide|anywhere|global|remote|international"
  ).split("|"),
);
const SEGMENT = /\s*[·•|;]\s*/;

export const isRegionName = (name: string) =>
  REGION_NAMES.has(name.trim().toLowerCase().replace(/\s+/g, " "));

function withoutRegions(location: string): string {
  return location
    .split(SEGMENT)
    .filter((part) => !isRegionName(part))
    .join(" · ");
}

// The GeoNames id of the first city a job's location names, 0 for none; `places` (job-places.ts) settles shared names.
export function jobCity(location: string, places: string): number {
  const key = `${places}\u0000${location}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const countries = places.split(" ").filter((token) => /^[A-Z]{2}$/.test(token));
  const text = withoutRegions(location);
  const id = text.trim() ? (geocode(text, countries)?.id ?? 0) : 0;
  if (cache.size >= CACHE_MAX) cache.clear();
  cache.set(key, id);
  return id;
}
