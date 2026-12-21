import type { Metadata } from "next";
import { ToolsPage } from "@/features/board/components/tools/tools-page";
import { PageCrumbs } from "@/components/marketing/page-crumbs";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages } from "@/i18n/server";
import { freeToolsCopy } from "@/content/pages";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.tools;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages("freeTools");
  const { description } = freeToolsCopy(t);
  return localizedMetadata({ title: t.meta.title, description, path: PATH });
}

export default async function FreeTools() {
  await requirePublished(PATH);
  const t = await getMessages("freeTools");
  return (
    <>
      <PageCrumbs name={t.meta.title} path={PATH} />
      <ToolsPage />
    </>
  );
}
