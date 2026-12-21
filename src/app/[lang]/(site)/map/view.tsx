import type { Metadata } from "next";
import { CITIES_LISTED, type CityPoint } from "@/features/board/components/map/map-files";
import { MapPage } from "@/features/board/components/map/map-page";
import { firstPlaces } from "@/features/board/lib/first-jobs";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.map;

export async function generateMetadata(): Promise<Metadata> {
  const { map } = await getMessages("boardMeta");
  return localizedMetadata({ ...map, path: PATH });
}

// The cities whose cards are in view as the page opens come with their details, the rest of the list without, and the
// others with what the map draws of them: 8 KB in place of 44. The page gets them in full once it is used.
const IN_FULL = 10;
const tenth = (degrees: number) => Math.round(degrees * 10) / 10;

export default async function JobMap() {
  await requirePublished(PATH);
  const places = await firstPlaces();
  const initial = places && {
    ...places,
    countries: [],
    cities: places.cities.slice(0, CITIES_LISTED).map((city, at) => ({
      ...city,
      ...(at < IN_FULL
        ? { photo: city.photo && { small: city.photo.small, page: "", by: "", licence: "" } }
        : { remote: 0, pay: null, roles: [], top: [], photo: null }),
    })),
  };
  const others = places?.cities
    .slice(CITIES_LISTED)
    .map(({ name, lat, lon, jobs }): CityPoint => [name, tenth(lat), tenth(lon), jobs]);
  return (
    <MessagesFor namespaces={["board", "boardMap"]}>
      <MapPage initial={initial} others={others} />
    </MessagesFor>
  );
}
