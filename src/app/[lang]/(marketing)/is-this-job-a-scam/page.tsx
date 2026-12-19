import type { Metadata } from "next";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { ScamCheckTool } from "@/components/scam-check/scam-check-tool";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { SCAM_CHECK_PAGE } from "@/lib/seo-pages/pages";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { scamCheckFaq } from "./faq";

const PATH = SCAM_CHECK_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("scamCheck");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function ScamCheckPage() {
  await requirePublished(PATH);
  const t = await getMessages("scamCheck");
  const locale = await getLocale();
  const href = await getLocalize();
  const faq = scamCheckFaq(t.faq);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.intro,
  };
  const frame = await toolFrame(locale, "scamCheck");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <ScamCheckTool t={t.tool} locale={locale} />
        </ToolStage>
        <FrameGap />
        <FaqSection id="scam-check-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      <ClosingCta
        frame={frame}
        titleId="scam-check-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={CHROME_STORE_URL ?? ROUTES.dashboardJobs}
        action={t.closing.cta}
        note={t.closing.note}
        variant="ghost"
        desktopOnly={CHROME_STORE_URL !== null}
      />
    </>
  );
}
