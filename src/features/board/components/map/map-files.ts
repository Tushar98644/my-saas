import { picture } from "@/lib/assets/pictures";

// The map page's own files (docs/third-party-notices.md). The flags stay on the site itself: a browser draws a
// symbol (<use>) from no other. Browsers keep them a week (next.config.ts), so changed ones need a new ?v=.
export const WORLD_URL = picture("/board/world.json");
// The countries in view when the map opens, made from the one above by scripts/assets/globe.mjs.
export const GLOBE_URL = picture("/board/globe.json");
export const FLAGS_URL = "/board/flags.svg";
// The Free tools page's four, cut from it: 2 KB in place of 32.
export const LOCAL_FLAGS_URL = "/board/flags-local.svg";

// How many cities the list shows at first, and what the page says of the others until it is used.
export const CITIES_LISTED = 40;
export type CityPoint = [name: string, lat: number, lon: number, jobs: number];

// How the globe looks and where it opens, for both that draw it: globe.tsx at first, city-map.tsx once it is used.
export const HOME = { lon: -42, lat: 40 };
export const SEA = "#c5d7f7";
export const INK = "#0a0a0a";
export const BLUE = "#2f4ec4";
// The pen drawings' paints, very light, one a country so that no two neighbours match (world.json "tint").
export const TINTS = ["#e5eaff", "#fdebe6", "#ebe5fd", "#f4f4fc", "#e4f1fe"] as const;

// The globe's width when it opens: a little larger than the map, its top and its Atlantic side in view.
export const globeWidth = (width: number, height: number) =>
  Math.min(width * 1.3, height * 1.45) || 600;

// Our own copy (scripts/assets/city-pictures.ts), or Commons', which makes its thumbnails at a few set widths.
// The soft ones are for a page's first load, half as wide.
const WIDTHS = { listSoft: 60, list: 120, wideSoft: 250, wide: 500 };
const OWN = { listSoft: "-small", list: "-small", wideSoft: "-soft", wide: "" };
export const photoAt = ({ small }: { small: string }, size: keyof typeof WIDTHS) =>
  small.startsWith("/board/")
    ? picture(`/board/${small.slice(7)}${OWN[size]}.avif`)
    : small.replace("/250px-", `/${WIDTHS[size]}px-`);
