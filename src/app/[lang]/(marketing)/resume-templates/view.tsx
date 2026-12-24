import type { Metadata } from "next";
import { FormatImage } from "@/features/resume/components/formats/format-image";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { k } from "@/components/site/kit";
import { toolFrame } from "@/components/site/tool-frame";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { isProTemplate, TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { RESUME_TEMPLATES_PAGE } from "@/content/pages";
import { appUrl } from "@/lib/env";
import { cn } from "@/lib/utils";
import { Pill } from "@/features/tools/components/shared/drawn";
import { NoteCard } from "@/components/marketing/note-rows";
import { freeFormats } from "@/components/marketing/product-copy";
import {
  MoreTools,
  TOOL_BODY,
  ToolClosing,
  ToolHero,
  ToolQuestions,
} from "@/components/marketing/section";
import { PAINT_CLASS } from "@/components/site/tool-art";
import { seoRelated, templatesMeta } from "@/components/marketing/seo-copy";
import { RelatedLinks } from "@/components/marketing/guide-parts";
import { formatInfo, proCount, templatesContent } from "./content";
import {
  FormatPreviewHost,
  type PreviewFormat,
  PreviewFormatButton,
  UseFormatButton,
} from "./use-format-button";

export async function generateMetadata(): Promise<Metadata> {
  return localizedMetadata(templatesMeta(await getMessages("resumeTemplates"), await getFormat()));
}

const IMAGE_SIZES = "(min-width: 1024px) 331px, (min-width: 640px) 45vw, 80vw";

export default async function ResumeTemplatesPage() {
  const locale = await getLocale();
  const frame = await toolFrame(locale, "resumeTemplates");
  const format = await getFormat();
  const href = await getLocalize();
  const t = await getMessages("resumeTemplates");
  const product = await getMessages("product");
  const seo = await getMessages("seo");
  const { templates, gallery } = await getMessages("formats");
  const { pro } = await getMessages("app");
  const content = templatesContent(t, format, href);
  const formats: readonly PreviewFormat[] = TEMPLATE_LIST.map((info) => ({
    info: formatInfo(t, info),
    pro: isProTemplate(info.id),
    description: templates[info.id].description,
  }));
  const labels = {
    preview: t.preview,
    use: t.use,
    close: t.close,
    imageAlt: t.imageAlt,
    pro: pro.comesWith,
    gallery,
  };
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(RESUME_TEMPLATES_PAGE.path) },
  ];
  return (
    <div className={PAINT_CLASS[frame.paint]}>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), locale)} />
      <ToolHero
        frame={frame}
        eyebrow={t.eyebrow}
        privacy={fmt(t.planNote, {
          freeFormats: freeFormats(format),
          proCount: format.number(proCount),
          pro: PLANS.pro.name,
        })}
        title={fmt(t.title, { count: format.number(TEMPLATE_IDS.length) })}
        titleEm={t.titleEm}
      >
        {t.intro}
      </ToolHero>
      <div className={cn("container-page", TOOL_BODY)}>
        <section aria-labelledby="formats-title">
          <h2 id="formats-title" className="sr-only">
            {t.formatsTitle}
          </h2>
          <ul role="list" className="grid gap-5 max-sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {formats.map(({ info, pro: comesWithPro }) => {
              const titleId = `format-${info.id}`;
              return (
                <li key={info.id} id={info.id} className="scroll-mt-24">
                  <article
                    aria-labelledby={titleId}
                    className={cn(k.panel, "group flex h-full flex-col p-2")}
                  >
                    <span className="block h-76 overflow-hidden rounded-[14px] bg-(--soft) px-8 pt-6 max-lg:px-6 max-lg:pt-5 max-sm:h-64">
                      <span className="block overflow-hidden rounded-t-md transition-[translate] duration-200 group-hover:-translate-y-1.5">
                        <FormatImage
                          info={info}
                          sizes={IMAGE_SIZES}
                          late
                          alt={fmt(t.imageAlt, { name: info.name })}
                          words={gallery}
                        />
                      </span>
                    </span>
                    <PreviewFormatButton id={info.id} name={info.name} label={t.preview} />
                    <div className="flex flex-1 flex-col px-4 pt-4.5 pb-3 max-sm:px-3">
                      <div className="flex items-center justify-between gap-4">
                        <h3
                          id={titleId}
                          className="font-display text-[25px]/[1.15] tracking-[-0.015em] text-ink"
                        >
                          {info.name}
                        </h3>
                        <Pill className={cn(comesWithPro && "bg-(--surface-3) text-ink")}>
                          {PLANS[comesWithPro ? "pro" : "free"].name}
                        </Pill>
                      </div>
                      <p className="mt-2 text-[15px]/[1.5] text-pretty text-ink">{info.bestFor}</p>
                      <p className="mt-1.5 text-[14.5px]/[1.5] text-pretty text-muted">
                        {info.description}
                      </p>
                      <div className="mt-auto flex pt-4">
                        <UseFormatButton id={info.id} name={info.name} label={t.use} />
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          <FormatPreviewHost formats={formats} labels={labels} />
        </section>

        <NoteCard id="common-title" title={t.commonTitle} notes={content.common} columns />

        <ToolQuestions
          id="templates-faq-title"
          title={product.common.questions}
          items={content.faq}
        >
          <ToolClosing
            titleId="templates-end-title"
            title={seo.checkCta.title}
            art={product.builder.closing.otto}
            note={product.builder.closing.note}
            href={href(ROUTES.studio)}
            action={product.common.checkButtons.check}
          />
        </ToolQuestions>
        <MoreTools frame={frame} />
        <RelatedLinks
          title={product.common.keepReading}
          links={await seoRelated(product, seo, format, href, ["ats", "compare", "pricing"])}
        />
      </div>
    </div>
  );
}
