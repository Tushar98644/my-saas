import type { Metadata } from "next";
import { MapPage } from "@/components/board/map-page";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

const PATH = BOARD_PATHS.map;

export async function generateMetadata(): Promise<Metadata> {
  const { map } = await getMessages("boardMeta");
  return localizedMetadata({ ...map, path: PATH });
}

export default async function JobMap() {
  await requirePublished(PATH);
  return (
    <MessagesFor namespaces={["boardMap"]}>
      <MapPage />
    </MessagesFor>
  );
}
