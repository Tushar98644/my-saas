import { picture } from "@/lib/assets/pictures";

// A browser draws <use> from no other site. Kept a week, so a changed file needs a new ?v=.
export const WORLD_URL = picture("/board/world.json");
export const GLOBE_URL = picture("/board/globe.json");
export const FLAGS_URL = picture("/board/flags.svg");

export const CITIES_LISTED = 40;
export type CityPoint = [name: string, lat: number, lon: number, jobs: number];

export const HOME = { lon: -42, lat: 40 };
export const SEA = "#c5d7f7";
export const INK = "#0a0a0a";
export const BLUE = "#2f4ec4";
export const TINTS = ["#e5eaff", "#fdebe6", "#ebe5fd", "#f4f4fc", "#e4f1fe"] as const;

export const globeWidth = (width: number, height: number) =>
  Math.min(width * 1.3, height * 1.45) || 600;

// Commons makes its thumbnails at a few set widths only.
const WIDTHS = { listSoft: 60, list: 120, wideSoft: 120, wide: 500 };
const OWN = { listSoft: "-small", list: "-small", wideSoft: "-soft", wide: "" };
export const photoAt = ({ small }: { small: string }, size: keyof typeof WIDTHS) =>
  small.startsWith("/board/")
    ? picture(`/board/${small.slice(7)}${OWN[size]}.avif`)
    : small.replace("/250px-", `/${WIDTHS[size]}px-`);
