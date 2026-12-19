import type { Metadata } from "next";
import { SalariesPage } from "@/components/board/salaries-page";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

const PATH = BOARD_PATHS.salaries;

export async function generateMetadata(): Promise<Metadata> {
  const { salaries } = await getMessages("boardMeta");
  return localizedMetadata({ ...salaries, path: PATH });
}

export default async function Salaries() {
  await requirePublished(PATH);
  return (
    <MessagesFor namespaces={["boardSalaries"]}>
      <SalariesPage />
    </MessagesFor>
  );
}
