import type { Metadata } from "next";
import { FormatImage } from "@/features/resume/components/formats/format-image";
import { OttoNote } from "@/components/mascot/otto-note";
import { ROUTES } from "@/components/site/routes";
import { k } from "@/components/site/kit";
import { toolFrame } from "@/components/site/tool-frame";
import { PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { isProTemplate, TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { RESUME_TEMPLATES_PAGE } from "@/content/pages";
import { cn } from "@/lib/utils";
import { displayItalic } from "@/components/marketing/display-italic";
import { FaqList } from "@/components/marketing/faq-list";
import { freeFormats } from "@/components/marketing/product-copy";
import { MoreTools, ToolArt } from "@/components/marketing/section";
import { seoRelated, templatesMeta } from "@/components/marketing/seo-copy";
import {
  Band,
  Breadcrumbs,
  CheckCta,
  H2_CLASSES,
  H3_CLASSES,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "@/components/marketing/guide-parts";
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

// The drawn widths: three columns of at most 20rem, two of half the page, one of the page less its padding.
const IMAGE_SIZES =
  "(min-width: 1344px) 20rem, (min-width: 1024px) calc(33vw - 8.5rem), (min-width: 640px) calc(50vw - 9.125rem), calc(100vw - 7.125rem)";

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
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        back={frame.back}
        language={locale}
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: t.crumb, path: href(RESUME_TEMPLATES_PAGE.path) },
        ]}
      />
      <PageIntro
        art={<ToolArt src={frame.art} />}
        eyebrow={t.eyebrow}
        title={
          <>
            {fmt(t.title, { count: format.number(TEMPLATE_IDS.length) })}{" "}
            <em className={displayItalic.className}>{t.titleEm}</em>
          </>
        }
      >
        <p>
          {fmt(t.intro, {
            freeFormats: freeFormats(format),
            proCount: format.number(proCount),
            pro: PLANS.pro.name,
          })}
        </p>
      </PageIntro>
      <OttoNote live={false} message={t.tip} className="mt-2 max-w-2xl" />

      <section aria-labelledby="formats-title" className="mt-8">
        <h2 id="formats-title" className="sr-only">
          {t.formatsTitle}
        </h2>
        <ul role="list" className={cn(k.cells, "sm:grid-cols-2 lg:grid-cols-3")}>
          {formats.map(({ info }) => {
            const titleId = `format-${info.id}`;
            return (
              <li key={info.id} id={info.id} className="scroll-mt-24">
                <article aria-labelledby={titleId} className={cn(k.cell, "group")}>
                  <h3 id={titleId} className={k.cellTitle}>
                    {info.name}
                  </h3>
                  <span
                    className={cn(
                      k.panel,
                      "mt-3 block h-56 overflow-hidden px-6 pt-6 has-[[data-format-failed]]:z-10",
                    )}
                  >
                    <FormatImage
                      info={info}
                      sizes={IMAGE_SIZES}
                      loading="lazy"
                      alt={fmt(t.imageAlt, { name: info.name })}
                      words={gallery}
                      className="shadow-page transition-[translate,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-page-lift"
                    />
                  </span>
                  <PreviewFormatButton id={info.id} name={info.name} label={t.preview} />
                  <p className="mt-3 text-[15px]/6 font-medium text-pretty text-ink">
                    {info.bestFor}
                  </p>
                  <p className={k.cellText}>{info.description}</p>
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

      <Band />

      <section aria-labelledby="common-title">
        <h2 id="common-title" className={H2_CLASSES}>
          {t.commonTitle}
        </h2>
        <ul role="list" className={cn(k.rows, "mt-8")}>
          {content.common.map(({ title, text }) => (
            <li key={title} className="grid gap-2 py-6 sm:grid-cols-2 sm:gap-8">
              <h3 className={H3_CLASSES}>{title}</h3>
              <p className={TEXT_CLASSES}>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="templates-faq-title"
        className="mt-16 grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]"
      >
        <h2 id="templates-faq-title" className={H2_CLASSES}>
          {product.common.questions}
        </h2>
        <FaqList items={content.faq} />
      </section>

      <CheckCta
        className="mt-16"
        title={seo.checkCta.title}
        labels={product.common.checkButtons}
        href={href}
      >
        {seo.checkCta.text}
      </CheckCta>

      <MoreTools frame={frame} className="mt-16" />

      <RelatedLinks
        className="mt-16"
        title={product.common.keepReading}
        links={await seoRelated(product, seo, format, href, ["ats", "compare", "pricing"])}
      />
    </div>
  );
}
