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
import { FaqColumns } from "@/components/marketing/faq-list";
import { NoteColumns } from "@/components/marketing/note-rows";
import { freeFormats } from "@/components/marketing/product-copy";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "@/components/marketing/section";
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

// The drawn widths: a third, a half or all of the page, less its padding and the gaps.
const IMAGE_SIZES =
  "(min-width: 1360px) 411px, (min-width: 1024px) calc(33vw - 43px), (min-width: 640px) calc(50vw - 40px), calc(100vw - 32px)";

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
    <>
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
      <div className="container-page flex flex-col gap-14 pb-16 max-sm:gap-10 max-sm:pb-12">
        <section aria-labelledby="formats-title">
          <h2 id="formats-title" className="sr-only">
            {t.formatsTitle}
          </h2>
          <ul
            role="list"
            className="grid gap-x-6 gap-y-12 max-sm:gap-y-9 sm:grid-cols-2 lg:grid-cols-3"
          >
            {formats.map(({ info, pro: comesWithPro }) => {
              const titleId = `format-${info.id}`;
              return (
                <li key={info.id} id={info.id} className="scroll-mt-24">
                  <article
                    aria-labelledby={titleId}
                    className="group relative flex h-full flex-col"
                  >
                    <span
                      className={cn(
                        k.panel,
                        "block h-80 overflow-hidden transition-shadow group-hover:shadow-[0_0_0_1px_var(--ink)] has-[[data-format-failed]]:z-10 max-sm:h-56",
                      )}
                    >
                      <FormatImage
                        info={info}
                        sizes={IMAGE_SIZES}
                        late
                        alt={fmt(t.imageAlt, { name: info.name })}
                        words={gallery}
                      />
                    </span>
                    <PreviewFormatButton id={info.id} name={info.name} label={t.preview} />
                    <div className="mt-4 flex items-baseline justify-between gap-4">
                      <h3 id={titleId} className="text-[16px]/6 font-semibold text-ink">
                        {info.name}
                      </h3>
                      <span className="text-[14px]/6 text-muted">
                        {PLANS[comesWithPro ? "pro" : "free"].name}
                      </span>
                    </div>
                    <p className="text-[15px]/6 text-pretty text-ink">{info.bestFor}</p>
                    <p className="mt-1.5 text-[14.5px]/[1.5] text-pretty text-muted">
                      {info.description}
                    </p>
                    <div className="mt-auto flex pt-4">
                      <UseFormatButton id={info.id} name={info.name} label={t.use} />
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          <FormatPreviewHost formats={formats} labels={labels} />
        </section>

        <ToolSection id="common-title" title={t.commonTitle}>
          <NoteColumns notes={content.common} />
        </ToolSection>

        <ToolSection id="templates-faq-title" title={product.common.questions}>
          <FaqColumns items={content.faq} />
        </ToolSection>

        <ToolClosing
          titleId="templates-end-title"
          title={seo.checkCta.title}
          art={product.builder.closing.otto}
          note={product.builder.closing.note}
          href={href(ROUTES.studio)}
          action={product.common.checkButtons.check}
        />
        <MoreTools frame={frame} />
        <RelatedLinks
          title={product.common.keepReading}
          links={await seoRelated(product, seo, format, href, ["ats", "compare", "pricing"])}
        />
      </div>
    </>
  );
}
