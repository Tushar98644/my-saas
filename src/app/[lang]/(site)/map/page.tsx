import type { Metadata } from "next";
import { MapPage } from "@/features/board/components/map-page";
import { firstPlaces } from "@/features/board/lib/first-jobs";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.map;

export async function generateMetadata(): Promise<Metadata> {
  const { map } = await getMessages("boardMeta");
  return localizedMetadata({ ...map, path: PATH });
}

// Kept a day, and renewed by the daily job run, like the home page.
export const revalidate = 86400;

export default async function JobMap() {
  await requirePublished(PATH);
  const initial = await firstPlaces();
  return (
    <MessagesFor namespaces={["boardMap"]}>
      <MapPage initial={initial} />
    </MessagesFor>
  );
}
