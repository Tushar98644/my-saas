import { Notes } from "@/components/marketing/feature-page";
import { HERO_BUTTONS_CLASSES } from "@/components/marketing/guide-parts";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "@/components/marketing/section";
import { siteButton } from "@/components/site/button";
import { artSrc } from "@/components/site/tool-art";
import { toolFrame } from "@/components/site/tool-frame";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { getLocalize } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { BOARD_PATHS } from "@/content/paths";
import { SiteNav } from "../ui/site-nav";
import { ExtensionDemo } from "./extension-demo";

const STORE = CHROME_STORE_URL ?? "/extension";

// Otto for Chrome in the tool pages' frame: how applying works and what Pro adds beside Otto
// doing it, then what is free.
export async function ExtensionPage() {
  const [t, { sample }, { chrome }, { otto }, locale, href] = await Promise.all([
    getMessages("boardExtension"),
    getMessages("board"),
    getMessages("freeTools"),
    getMessages("common"),
    getLocale(),
    getLocalize(),
  ]);
  // The tools that help the tracker's visitors next help here too.
  const frame = { ...(await toolFrame(locale, "applicationTracker")), art: artSrc("extension") };
  const { match, rights, save, fill, draft, private: secret } = t.features;
  return (
    <div className="board">
      <SiteNav active="extension" />
      <div className="site-v2">
        <main id="main">
          <ToolHero
            frame={frame}
            eyebrow={chrome.title}
            privacy={t.needs}
            title={t.h1}
            actions={
              <div className={cn(HERO_BUTTONS_CLASSES, "mt-5")}>
                <a
                  className={siteButton({ size: "lg" })}
                  href={STORE}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t.add}
                </a>
                <a
                  className={siteButton({ variant: "ghost", size: "lg" })}
                  href={href(BOARD_PATHS.jobs)}
                >
                  {t.browse}
                </a>
              </div>
            }
          >
            {t.lede}
          </ToolHero>
          <div className="container-page flex flex-col gap-14 pt-6 pb-16 max-sm:gap-10 max-sm:pt-5 max-sm:pb-12">
            <div className="grid gap-x-12 gap-y-10 wide:grid-cols-2 wide:grid-rows-[auto_1fr]">
              <ToolSection id="how" title={t.how}>
                <Notes notes={[t.steps.open, t.steps.fill, t.steps.check]} numbered />
              </ToolSection>
              <ExtensionDemo sample={sample} again={t.again} />
              <ToolSection id="pro" title={t.pro}>
                <Notes notes={[fill, draft]} />
              </ToolSection>
            </div>
            <ToolSection id="free" title={t.free}>
              {/* One under the other, the line between the two lists is drawn once. */}
              <div className="grid gap-x-12 max-lg:*:not-first:border-t-0 lg:grid-cols-2 lg:items-start">
                <Notes notes={[match, rights]} />
                <Notes notes={[save, secret]} />
              </div>
            </ToolSection>
            <ToolClosing
              titleId="extension-end-title"
              title={t.end.title}
              art={otto}
              note={t.end.text}
              href={STORE}
              action={t.add}
              variant="primary"
              desktopOnly
            />
            <MoreTools frame={frame} />
          </div>
        </main>
      </div>
    </div>
  );
}
