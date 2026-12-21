import type { Metadata } from "next";
import { ExtensionPage } from "@/features/board/components/tools/extension-page";
import { JsonLd } from "@/components/site/json-ld";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages, MessagesFor } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { browserExtensionJsonLd } from "@/lib/seo/json-ld";
import { BOARD_PATHS } from "@/content/paths";

const PATH = BOARD_PATHS.extension;

export async function generateMetadata(): Promise<Metadata> {
  const { extension } = await getMessages("boardMeta");
  return localizedMetadata({ ...extension, path: PATH });
}

export default async function ChromeExtension() {
  await requirePublished(PATH);
  const [{ extension }, { chrome }, { sample }, locale, href] = await Promise.all([
    getMessages("boardMeta"),
    getMessages("freeTools"),
    getMessages("board"),
    getLocale(),
    getLocalize(),
  ]);
  return (
    <MessagesFor namespaces={["boardExtension"]}>
      {CHROME_STORE_URL ? (
        <JsonLd
          data={browserExtensionJsonLd(
            {
              name: chrome.title,
              description: extension.description,
              installUrl: CHROME_STORE_URL,
              path: href(PATH),
            },
            appUrl(),
            locale,
          )}
        />
      ) : null}
      <ExtensionPage sample={sample} />
    </MessagesFor>
  );
}
