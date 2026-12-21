import type { PlaceCity } from "./places";

// Where else to look from a city's page (/map/<city>): the cities with this search's jobs within a short trip, or else
// the ones with the most. Most jobs first.
const NEAR_KM = 300;
const SHOWN = 6;

export type Spot = { id: number; lat: number; lon: number };

export function kmBetween(a: Spot, b: Spot): number {
  const rad = Math.PI / 180;
  const half = (x: number, y: number) => Math.sin(((y - x) * rad) / 2) ** 2;
  const h = half(a.lat, b.lat) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * half(a.lon, b.lon);
  return 12_742 * Math.asin(Math.sqrt(h));
}

export function citiesAround(
  cities: readonly PlaceCity[],
  here: Spot,
): { near: boolean; cities: PlaceCity[] } {
  const others = cities.filter((city) => city.id !== here.id);
  const near = others.filter((city) => kmBetween(here, city) <= NEAR_KM);
  return near.length >= 2
    ? { near: true, cities: near.slice(0, SHOWN) }
    : { near: false, cities: others.slice(0, SHOWN) };
}
