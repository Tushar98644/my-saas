import { picture } from "@/lib/assets/pictures";

// The map page's own files, written by scripts/assets/map-files.ts. The flags stay on the site itself: a browser draws a
// symbol (<use>) from no other. Browsers keep them a week (next.config.ts), so changed ones need a new ?v=.
export const WORLD_URL = picture("/board/world.json");
export const FLAGS_URL = "/board/flags.svg";
export const TILES_ORIGIN = "https://tiles.openfreemap.org";
