import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { ToolCard } from "@/components/marketing/section";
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
      <ToolCard id="scam-check-next-title" title={t.tool.next.title}>
        <ol
          role="list"
          className="grid gap-x-7 gap-y-4 text-[15px]/6 text-pretty text-ink lg:grid-cols-5"
        >
          {STEPS.map((step, index) => (
            <li key={step} className="flex gap-3.5 lg:flex-col lg:gap-3">
              <span className="grid size-7 flex-none place-items-center rounded-full bg-(--soft) text-[14px] font-semibold text-(--deep)">
                {index + 1}
              </span>
              {t.tool.next.steps[step]}
            </li>
          ))}
        </ol>
      </ToolCard>
    ),
    faq: faqItems(en.faq, t.faq),
    extension: true,
  });
}
