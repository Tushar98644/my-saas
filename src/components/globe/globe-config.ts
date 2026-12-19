import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";
import { tintStyle } from "@/components/dashboard/jobs/map-tint";
import type { MapPin } from "@/lib/job-feed/types";

// OpenFreeMap: free vector tiles with no key (docs/third-party-notices.md, "Map").
export const GLOBE_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

// The owner's storybook look (2026-12-18): paper-white land, a cold blue-grey watercolour sea, soft inky blacks and one
// saturated accent, Otto's red pen (site-v2.css --fail), on the job bubbles only. MapLibre paints can't read CSS
// variables. The site is light only; the dark set is ready for the day it gets a dark theme (paletteFor).
export const GLOBE_PALETTE = {
  light: {
    ink: "#22292e",
    bubble: "#c2412d",
    picked: "#22292e",
    surface: "#fbfaf6",
    hairline: "rgba(34, 41, 46, 0.28)",
    sky: "#f4f3ef",
    horizon: "#dfe5e9",
    land: "#f6f3ec",
    wash: "#eeebe3",
    sea: "#c9d4db",
    seaEdge: "#b3c1ca",
    border: "#b8c0c5",
  },
  dark: {
    ink: "#e9ecee",
    bubble: "#d9573f",
    picked: "#e9ecee",
    surface: "#1a2025",
    hairline: "rgba(233, 236, 238, 0.3)",
    sky: "#141a1f",
    horizon: "#222b31",
    land: "#262d31",
    wash: "#2c3337",
    sea: "#1b252c",
    seaEdge: "#2a3740",
    border: "#4a555c",
  },
} as const;

export type GlobePalette = (typeof GLOBE_PALETTE)[keyof typeof GLOBE_PALETTE];

export function paletteFor(dark: boolean): GlobePalette {
  return dark ? GLOBE_PALETTE.dark : GLOBE_PALETTE.light;
}

export const GLOBE_ZOOM = {
  // Labels and roads wait until the globe is a country: at globe size they are only noise.
  labels: 3,
  // Close cities share one bubble until here, then each city has its own.
  clusterMax: 7,
  // A picked city fills the view; a picked job's city a little closer.
  city: 6,
  job: 9,
  max: 16,
  // The globe spins on its own only while it is still a globe.
  spinMax: 3,
} as const;

// One turn in two minutes: quiet and slow, never busy. The globe stops spinning for good at the first touch, and after a minute.
export const SPIN = { degreesPerSecond: 3, limitMs: 60_000 } as const;

// Bubbles of 22 to 40 px across: "727" fits in the smallest, and the biggest cities read as the biggest.
export const BUBBLE_RADIUS: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["get", "roles"],
  1,
  11,
  100,
  14,
  1000,
  17,
  10000,
  20,
];

// "1.2k" over 1,000, since the bubble's width is fixed.
export const BUBBLE_COUNT: ExpressionSpecification = [
  "case",
  [">=", ["get", "roles"], 10000],
  ["concat", ["to-string", ["round", ["/", ["get", "roles"], 1000]]], "k"],
  [">=", ["get", "roles"], 1000],
  ["concat", ["to-string", ["/", ["round", ["/", ["get", "roles"], 100]], 10]], "k"],
  ["to-string", ["get", "roles"]],
];

// The same short count as the bubble, for tests and the list beside it.
export function shortCount(roles: number): string {
  if (roles >= 10000) return `${Math.round(roles / 1000)}k`;
  if (roles >= 1000) return `${Math.round(roles / 100) / 10}k`;
  return String(roles);
}

const quiet = (minzoom: number | undefined) => Math.max(minzoom ?? 0, GLOBE_ZOOM.labels);

type Wash = { type: LayerSpecification["type"]; id: RegExp; paint: (p: GlobePalette) => object };

// The watercolour washes over the site's tints (map-tint.ts): first match wins.
const WASHES: readonly Wash[] = [
  { type: "background", id: /^background$/, paint: (p) => ({ "background-color": p.land }) },
  { type: "fill", id: /^water/, paint: (p) => ({ "fill-color": p.sea }) },
  { type: "line", id: /^waterway/, paint: (p) => ({ "line-color": p.seaEdge }) },
  { type: "fill", id: /^(park|landcover|landuse)/, paint: (p) => ({ "fill-color": p.wash }) },
  { type: "fill", id: /pier$/, paint: (p) => ({ "fill-color": p.land }) },
  { type: "line", id: /^boundary/, paint: (p) => ({ "line-color": p.border }) },
];

function washed(layer: LayerSpecification, palette: GlobePalette): LayerSpecification {
  const wash = WASHES.find((item) => item.type === layer.type && item.id.test(layer.id));
  const painted = wash
    ? ({ ...layer, paint: { ...layer.paint, ...wash.paint(palette) } } as LayerSpecification)
    : layer;
  return painted.type === "symbol" ? { ...painted, minzoom: quiet(painted.minzoom) } : painted;
}

// For map.setStyle's transformStyle: paper land, a watercolour sea, the globe, a soft sky, no labels at globe size.
export function globeStyle(
  previous: StyleSpecification | undefined,
  next: StyleSpecification,
  palette: GlobePalette = GLOBE_PALETTE.light,
): StyleSpecification {
  const tinted = tintStyle(previous, next);
  return {
    ...tinted,
    projection: { type: "globe" },
    sky: {
      "sky-color": palette.sky,
      "horizon-color": palette.horizon,
      "fog-color": palette.horizon,
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.6,
      "fog-ground-blend": 0.9,
      // No halo or glow round the globe (owner, 2026-12-18): a clean paper edge.
      "atmosphere-blend": 0,
    },
    layers: tinted.layers.map((layer) => washed(layer, palette)),
  };
}

export type GlobeCompany = { name: string; roles: number; hiring: boolean };

// A city on the globe: its jobs here, and on the dashboard the companies behind them.
export type GlobeCity = {
  key: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
  roles: number;
  href?: string;
  companies?: GlobeCompany[];
};

export const cityKeyOf = (city: MapPin["city"]): string =>
  `${city.name}\u0000${city.admin}\u0000${city.country}`;

// Every company pin of a city sits on the city's own point, so the globe shows one bubble per city instead.
export function citiesFromPins(
  pins: readonly MapPin[],
  label: (city: MapPin["city"]) => string,
): GlobeCity[] {
  const cities = new Map<string, GlobeCity & { companies: GlobeCompany[] }>();
  for (const pin of pins) {
    const key = cityKeyOf(pin.city);
    let city = cities.get(key);
    if (!city) {
      city = {
        key,
        name: pin.city.name,
        label: label(pin.city),
        lat: pin.lat,
        lng: pin.lng,
        roles: 0,
        companies: [],
      };
      cities.set(key, city);
    }
    city.roles += pin.roles;
    city.companies.push({ name: pin.name, roles: pin.roles, hiring: pin.hiring });
  }
  const list = [...cities.values()];
  for (const city of list) {
    city.companies.sort((a, b) => b.roles - a.roles || a.name.localeCompare(b.name));
  }
  return list.sort((a, b) => b.roles - a.roles || a.label.localeCompare(b.label));
}

export function cityFeatures(cities: readonly GlobeCity[]) {
  return {
    type: "FeatureCollection" as const,
    features: cities.map((city) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [city.lng, city.lat] },
      properties: { key: city.key, roles: city.roles, label: city.label },
    })),
  };
}

// The globe's zoom that fills about 80% of the box's short side (a 512 px tile: the globe is 512 * 2^z / π across).
export function fitGlobeZoom(width: number, height: number): number {
  const side = Math.max(1, Math.min(width, height));
  const zoom = Math.log2((side * 0.8 * Math.PI) / 512);
  return Math.round(Math.min(2.4, Math.max(0, zoom)) * 100) / 100;
}

// Where the globe first faces: the jobs' weighted middle in longitude (a circular mean, so 170° and -170° meet at
// 180°, not 0°), tipped a little north, where most cities are.
export function startCenter(cities: readonly Pick<GlobeCity, "lng" | "lat" | "roles">[]): {
  lng: number;
  lat: number;
} {
  let x = 0;
  let y = 0;
  let lat = 0;
  let weight = 0;
  for (const city of cities) {
    const w = Math.max(1, city.roles);
    const rad = (city.lng * Math.PI) / 180;
    x += Math.cos(rad) * w;
    y += Math.sin(rad) * w;
    lat += city.lat * w;
    weight += w;
  }
  if (weight === 0) return { lng: 10, lat: 25 };
  const lng = Math.round(((Math.atan2(y, x) * 180) / Math.PI) * 100) / 100;
  const middle = Math.min(45, Math.max(10, lat / weight));
  return { lng: Object.is(lng, -0) ? 0 : lng, lat: Math.round(middle * 100) / 100 };
}

// Points that span more than a region are shown as the whole globe; a region's are framed.
export function spansWorld(points: readonly [number, number][]): boolean {
  if (points.length < 2) return false;
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  return Math.max(...lngs) - Math.min(...lngs) > 90 || Math.max(...lats) - Math.min(...lats) > 50;
}

export type SpinState = { reduced: boolean; touched: boolean; visible: boolean; zoom: number };

export function canSpin(state: SpinState): boolean {
  return !state.reduced && !state.touched && state.visible && state.zoom < GLOBE_ZOOM.spinMax;
}

// The next centre of a spin step that lasts `ms`, turning as the Earth does, wrapped into -180..180.
export function spunLng(lng: number, ms: number): number {
  const next = lng - (SPIN.degreesPerSecond * ms) / 1000;
  return ((((next + 180) % 360) + 360) % 360) - 180;
}
