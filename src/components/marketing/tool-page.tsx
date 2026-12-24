import type { ReactNode } from "react";
import { JsonLd } from "@/components/site/json-ld";
import { FieldWords } from "@/components/ui/field-words";
import { ROUTES } from "@/components/site/routes";
import { PAINT_CLASS, type ToolPageId } from "@/components/site/tool-art";
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { fmt } from "@/i18n/format";
import { getLocalize } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { FaqItem } from "./faq-list";
import { MoreTools, TOOL_BODY, ToolClosing, ToolHero, ToolQuestions } from "./section";

type ToolWords = {
  toolName: string;
  eyebrow: string;
  title: string;
  titleEm: string;
  intro: string;
  faqTitle: string;
  closing?: { title: string; otto: string; cta: string; note: string };
};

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
  const [locale, href, fields] = await Promise.all([
    getLocale(),
    getLocalize(),
    getMessages("fields"),
  ]);
  const frame = await toolFrame(locale, tool);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(path),
    description: t.intro,
  };
  const store = extension ? CHROME_STORE_URL : null;
  return (
    <div className={PAINT_CLASS[frame.paint]}>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero
        frame={frame}
        eyebrow={`${t.eyebrow}.`}
        privacy={privacy}
        title={t.title}
        titleEm={t.titleEm}
      >
        {t.intro}
      </ToolHero>
      <div className={cn("container-page", TOOL_BODY)}>
        <FieldWords words={fields}>{stage}</FieldWords>
        {section}
        <ToolQuestions id={`${id}-faq-title`} title={t.faqTitle} items={faq}>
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
        </ToolQuestions>
        <MoreTools frame={frame} />
      </div>
    </div>
  );
}
