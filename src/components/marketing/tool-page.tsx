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
import { FaqColumns, type FaqItem } from "./faq-list";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "./section";

type ToolWords = {
  toolName: string;
  eyebrow: string;
  title: string;
  titleEm: string;
  intro: string;
  faqTitle: string;
  closing?: { title: string; otto: string; cta: string; note: string };
};

// A free tool's whole page: its entry for search engines, a short title block, the tool itself (`stage`, built from
// features/tools/components/shared/workbench.tsx), a section of its own if it has one (a <ToolSection>), its questions,
// then one line with a button and three more tools. `privacy` says where the text goes, in the title block and nowhere
// else. The closing button goes to the jobs, or with `extension` to the Chrome Web Store on a computer.
export async function toolPage({
  id,
  tool,
  path,
  t,
  privacy,
  stage,
  section,
  faq,
  extension = false,
}: {
  id: string;
  tool: ToolPageId;
  path: string;
  t: ToolWords;
  privacy?: string;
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
      <ToolHero
        frame={frame}
        eyebrow={t.eyebrow}
        privacy={privacy}
        title={t.title}
        titleEm={t.titleEm}
      >
        {t.intro}
      </ToolHero>
      <div className="container-page">{stage}</div>
      <div className="container-page flex flex-col gap-14 pt-14 pb-16 max-sm:gap-10 max-sm:pt-10 max-sm:pb-12">
        {section}
        <ToolSection id={`${id}-faq-title`} title={t.faqTitle}>
          <FaqColumns items={faq} />
        </ToolSection>
        {t.closing ? (
          <ToolClosing
            titleId={`${id}-end-title`}
            title={t.closing.title}
            art={t.closing.otto}
            note={t.closing.note}
            href={store ?? ROUTES.dashboardJobs}
            action={t.closing.cta}
            desktopOnly={store !== null}
          />
        ) : null}
        <MoreTools frame={frame} />
      </div>
    </>
  );
}
