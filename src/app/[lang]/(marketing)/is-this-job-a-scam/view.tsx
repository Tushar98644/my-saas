import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { ToolSection } from "@/components/marketing/section";
import { toolPage } from "@/components/marketing/tool-page";
import { SCAM_CHECK_PAGE } from "@/content/pages";
import { ScamCheckTool } from "@/features/tools/components/scam-check/scam-check-tool";
import en from "@/data/texts/en/scam-check.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = SCAM_CHECK_PAGE.path;
const STEPS = ["site", "call", "search", "never", "report"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("scamCheck");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function ScamCheckPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("scamCheck"), getLocale()]);
  return toolPage({
    id: "scam-check",
    tool: "scamCheck",
    path: PATH,
    t,
    privacy: t.tool.privacy,
    stage: <ScamCheckTool t={t.tool} locale={locale} />,
    section: (
      <ToolSection id="scam-check-next-title" title={t.tool.next.title}>
        <ol className="list-decimal space-y-3 gap-x-12 text-[15px]/[1.6] text-pretty text-ink marker:text-muted lg:columns-2">
          {STEPS.map((step) => (
            <li key={step} className="ml-5 [break-inside:avoid] pl-1">
              {t.tool.next.steps[step]}
            </li>
          ))}
        </ol>
      </ToolSection>
    ),
    faq: faqItems(en.faq, t.faq),
    extension: true,
  });
}
