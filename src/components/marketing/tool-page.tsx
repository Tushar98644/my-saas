import type { ReactNode } from "react";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import type { ToolPageId } from "@/components/site/tool-art";
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { fmt } from "@/i18n/format";
import { getLocalize } from "@/i18n/publish";
import { getLocale } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { FaqItem } from "./faq-list";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  MoreTools,
  ToolHero,
  ToolStage,
} from "./section";

type ToolWords = {
  toolName: string;
  eyebrow: string;
  title: string;
  titleEm: string;
  intro: string;
  faqTitle: string;
  closing?: { title: string; otto: string; cta: string; note: string };
};

// A free tool's whole page: its entry for search engines, the hero, the tool itself (`stage`), a section of its own
// if it has one, its questions, then a last button and three more tools. The tool is the page's main action, so the
// button is a second one: to the jobs, or with `extension` to the Chrome Web Store on a computer.
export async function toolPage({
  id,
  tool,
  path,
  t,
  stage,
  section,
  faq,
  extension = false,
}: {
  id: string;
  tool: ToolPageId;
  path: string;
  t: ToolWords;
  stage: ReactNode;
  section?: ReactNode;
  faq: readonly FaqItem[];
  extension?: boolean;
}) {
  const [locale, href] = await Promise.all([getLocale(), getLocalize()]);
  const frame = await toolFrame(locale, tool);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(path),
    description: t.intro,
  };
  const store = extension ? CHROME_STORE_URL : null;
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
        <ToolStage>{stage}</ToolStage>
        <FrameGap />
        {section ? (
          <>
            {section}
            <FrameGap />
          </>
        ) : null}
        <FaqSection id={`${id}-faq-title`} title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      {t.closing ? (
        <ClosingCta
          frame={frame}
          titleId={`${id}-end-title`}
          title={t.closing.title}
          pose="read"
          art={t.closing.otto}
          href={store ?? ROUTES.dashboardJobs}
          action={t.closing.cta}
          note={t.closing.note}
          variant="ghost"
          desktopOnly={store !== null}
        />
      ) : (
        <MoreTools frame={frame} className="container-page pt-(--py) pb-24" />
      )}
    </>
  );
}
