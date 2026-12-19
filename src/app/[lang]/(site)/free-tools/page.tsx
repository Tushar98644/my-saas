import type { Metadata } from "next";
import { ToolsPage } from "@/components/board/tools-page";
import { PageCrumbs } from "../_components/page-crumbs";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getMessages } from "@/i18n/server";
import { freeToolsCopy } from "@/lib/seo-pages/pages";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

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
