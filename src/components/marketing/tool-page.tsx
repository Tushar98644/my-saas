import type { ReactNode } from "react";
import { JsonLd } from "@/components/site/json-ld";
import { k } from "@/components/site/kit";
import { ROUTES } from "@/components/site/routes";
import { ART_HEIGHT, ART_WIDTH, type ToolPageId } from "@/components/site/tool-art";
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { fmt } from "@/i18n/format";
import { getLocalize } from "@/i18n/publish";
import { getLocale } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { FaqList, type FaqItem } from "./faq-list";
import { displayItalic } from "./display-italic";
import { MoreTools, ToolBack, ToolClosing, ToolSection } from "./section";

type ToolWords = {
  toolName: string;
  eyebrow: string;
  title: string;
  titleEm: string;
  intro: string;
  faqTitle: string;
  closing?: { title: string; otto: string; cta: string; note: string };
};

// A free tool's whole page: its entry for search engines, a short centred title block, the tool itself (`stage`, built from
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
      <header className="container-page flex flex-col items-center pt-3 pb-9 text-center max-sm:pt-0.5 max-sm:pb-6">
        <ToolBack back={frame.back} />
        {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
        <img
          className="mt-3 h-auto w-18 max-sm:mt-1 max-sm:w-14"
          src={frame.art}
          width={ART_WIDTH}
          height={ART_HEIGHT}
          alt=""
        />
        <h1 className="mt-4 max-w-200 text-[44px]/[1.1] text-balance max-sm:mt-3 max-sm:text-[32px]">
          {t.title}
          {t.titleEm ? <em className={displayItalic.className}> {t.titleEm}</em> : null}
        </h1>
        <p className={cn(k.lead, "mt-3.5 max-w-160 text-balance")}>{t.intro}</p>
        <p className="mt-2 max-w-160 text-[14px]/[1.5] text-balance text-muted">
          <span className="font-medium text-ink">{t.eyebrow}.</span> {privacy}
        </p>
      </header>
      <div className="container-page">{stage}</div>
      <div className="container-page">
        <div className="mx-auto flex max-w-180 flex-col gap-14 pt-14 pb-16 max-sm:gap-10 max-sm:pt-10 max-sm:pb-12">
          {section}
          <ToolSection id={`${id}-faq-title`} title={t.faqTitle}>
            <FaqList items={faq} />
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
      </div>
    </>
  );
}
