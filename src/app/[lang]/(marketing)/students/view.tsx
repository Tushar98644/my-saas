import type { Metadata } from "next";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { rich } from "@/i18n/rich";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo/urls";
import {
  RESUME_BUILDER_PAGE,
  RESUME_CHECKER_PAGE,
  RESUME_TEMPLATES_PAGE,
  STUDENTS_PAGE,
  TRACKER_PAGE,
  fitTitle,
  studentValues,
} from "@/content/pages";
import { examplePath } from "@/content/paths";
import { cn } from "@/lib/utils";
import { LINK_CLASSES } from "@/components/marketing/guide-parts";
import { freeFormats } from "@/components/marketing/product-copy";
import {
  MoreTools,
  TOOL_BODY,
  ToolClosing,
  ToolHero,
  ToolQuestions,
} from "@/components/marketing/section";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { JsonLd } from "@/components/site/json-ld";
import {
  ART_HEIGHT,
  ART_WIDTH,
  artSrc,
  type Paint,
  PAINT_CLASS,
  TOOL_ART,
  TOOL_PAINT,
  type ToolPageId,
} from "@/components/site/tool-art";
import { LateImage } from "@/components/ui/late-image";
import { toolFrame } from "@/components/site/tool-frame";
import { CentreBlurb } from "./centre-blurb";
import { studentsFaq } from "./faq";

const PATH = STUDENTS_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("students");
  const format = await getFormat();
  const description = fmt(
    meta.description,
    studentValues((value) => format.number(value)),
  );
  return localizedMetadata({ ...fitTitle(meta.title), description, path: PATH });
}

export default async function StudentsPage() {
  await requirePublished(PATH);
  const t = await getMessages("students");
  const product = await getMessages("product");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const values = {
    ...studentValues((value) => format.number(value)),
    freeFormats: freeFormats(format),
  };
  const frame = {
    ...(await toolFrame(locale, "applicationTracker")),
    art: artSrc(TOOL_ART.resumeExamples),
    paint: TOOL_PAINT.resumeExamples,
  };
  const groups: {
    title: string;
    paint: Paint;
    tools: { key: keyof typeof t.tools; art: ToolPageId; href: string }[];
  }[] = [
    {
      title: t.noAccount,
      paint: "blue",
      tools: [
        { key: "checker", art: "resumeChecker", href: href(RESUME_CHECKER_PAGE.path) },
        { key: "templates", art: "resumeTemplates", href: href(RESUME_TEMPLATES_PAGE.path) },
        { key: "example", art: "resumeExamples", href: href(examplePath("new-grad")) },
      ],
    },
    {
      title: t.freeAccount,
      paint: "pink",
      tools: [
        { key: "jobs", art: "jobMatch", href: ROUTES.dashboardJobs },
        { key: "tailor", art: "resumeBuilder", href: href(RESUME_BUILDER_PAGE.path) },
        { key: "tracker", art: "applicationTracker", href: href(TRACKER_PAGE.path) },
      ],
    },
  ];
  const blurb = fmt(t.centres.blurb, {
    brand: BRAND.name,
    url: absoluteUrl(href(PATH), appUrl()),
  });
  const email = (chunk: string) => (
    <a href={`mailto:${BRAND.supportEmail}`} className={LINK_CLASSES}>
      {chunk}
    </a>
  );
  const faq = studentsFaq(t.faq, format, href);
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(PATH) },
  ];
  return (
    <div className={PAINT_CLASS[frame.paint]}>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), locale)} />
      <ToolHero
        frame={frame}
        eyebrow={t.eyebrow}
        privacy={t.actionNote}
        title={t.title}
        titleEm={t.titleEm}
        actions={
          <IntentLink
            href={href(ROUTES.studio)}
            className={siteButton({ size: "lg", className: "mt-5 w-full sm:w-auto" })}
          >
            {t.action}
            <Icon name="arrow" />
          </IntentLink>
        }
      >
        {t.intro}
      </ToolHero>
      <div className={cn("container-page", TOOL_BODY)}>
        <section aria-labelledby="students-free-title">
          <h2 id="students-free-title" className={k.h2}>
            {t.toolsTitle}
          </h2>
          <div className="mt-4 grid gap-5 max-sm:gap-4 lg:grid-cols-2">
            {groups.map(({ title, paint, tools }) => (
              <div key={title} className={cn(k.panel, PAINT_CLASS[paint], "overflow-clip")}>
                <div className={k.band}>
                  <h3 className={k.bandTitle}>{title}</h3>
                </div>
                <ul role="list" className="divide-y divide-border">
                  {tools.map((tool) => (
                    <li key={tool.key}>
                      <IntentLink
                        href={tool.href}
                        className="group grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-5 px-7 py-4 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent max-sm:grid-cols-[52px_minmax(0,1fr)] max-sm:gap-3.5 max-sm:px-4.5"
                      >
                        <LateImage
                          src={artSrc(TOOL_ART[tool.art])}
                          width={ART_WIDTH}
                          height={ART_HEIGHT}
                          alt=""
                          className="h-auto w-full"
                        />
                        <span className="grid gap-0.5">
                          <b className="text-[16px]/6 font-semibold text-ink decoration-1 underline-offset-3 group-hover:underline">
                            {t.tools[tool.key].title}
                          </b>
                          <span className="text-[14.5px]/[1.45] text-pretty text-muted">
                            {fmt(t.tools[tool.key].text, values)}
                          </span>
                        </span>
                        <Icon
                          name="arrow"
                          className="text-subtle transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-ink max-sm:hidden"
                        />
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
        <section
          id="career-centres"
          aria-labelledby="career-centres-title"
          className={cn(k.panel, "grid overflow-clip lg:grid-cols-2")}
        >
          <div className="px-7 py-6 max-sm:px-4.5 max-sm:py-5">
            <h2 id="career-centres-title" className={k.h2}>
              {t.centres.title}
            </h2>
            <p className={cn(k.lead, "mt-3")}>{fmt(t.centres.intro, { brand: BRAND.name })}</p>
            <p className={cn(k.lead, "mt-3")}>
              {rich(t.centres.contact, { link: email }, { email: BRAND.supportEmail })}
            </p>
          </div>
          <CentreBlurb
            title={t.centres.blurbTitle}
            text={blurb}
            hint={t.centres.blurbHint}
            words={t.centres}
          />
        </section>
        <ToolQuestions id="students-faq-title" title={t.faqTitle} items={faq}>
          <ToolClosing
            titleId="students-end-title"
            title={t.closing.title}
            art={t.closing.otto}
            note={t.closing.note}
            href={href(ROUTES.studio)}
            action={t.action}
            variant="primary"
          />
        </ToolQuestions>
        <MoreTools frame={frame} />
      </div>
    </div>
  );
}
