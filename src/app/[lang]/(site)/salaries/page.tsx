import type { Metadata } from "next";
import { SalariesPage } from "@/features/board/components/salaries-page";
import { firstSalaries } from "@/features/board/lib/first-jobs";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages, MessagesFor } from "@/i18n/server";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.salaries;

export async function generateMetadata(): Promise<Metadata> {
  const { salaries } = await getMessages("boardMeta");
  return localizedMetadata({ ...salaries, path: PATH });
}

// Kept a day, and renewed by the daily job run, like the home page.
export const revalidate = 86400;

export default async function Salaries() {
  await requirePublished(PATH);
  const initial = await firstSalaries();
  return (
    <MessagesFor namespaces={["boardSalaries"]}>
      <SalariesPage initial={initial} />
    </MessagesFor>
  );
}
