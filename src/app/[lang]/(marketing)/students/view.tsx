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
import { FaqColumns } from "@/components/marketing/faq-list";
import { LINK_CLASSES } from "@/components/marketing/guide-parts";
import { freeFormats } from "@/components/marketing/product-copy";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "@/components/marketing/section";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { JsonLd } from "@/components/site/json-ld";
import { artSrc, TOOL_ART } from "@/components/site/tool-art";
import { toolFrame } from "@/components/site/tool-frame";
import { Workbench, WorkHalf } from "@/features/tools/components/shared/workbench";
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
  // Its picture is the resume example's; the tools at the end are ones this page doesn't name.
  const frame = {
    ...(await toolFrame(locale, "applicationTracker")),
    art: artSrc(TOOL_ART.resumeExamples),
  };
  // Each tool's own page; the job cards live in the app, behind a free account.
  const halves: { title: string; tools: { key: keyof typeof t.tools; href: string }[] }[] = [
    {
      title: t.noAccount,
      tools: [
        { key: "checker", href: href(RESUME_CHECKER_PAGE.path) },
        { key: "templates", href: href(RESUME_TEMPLATES_PAGE.path) },
        { key: "example", href: href(examplePath("new-grad")) },
      ],
    },
    {
      title: t.freeAccount,
      tools: [
        { key: "jobs", href: ROUTES.dashboardJobs },
        { key: "tailor", href: href(RESUME_BUILDER_PAGE.path) },
        { key: "tracker", href: href(TRACKER_PAGE.path) },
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
    <>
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
      <div className="container-page flex flex-col gap-14 pt-8 pb-16 max-sm:gap-10 max-sm:pt-5 max-sm:pb-12">
        <ToolSection id="students-free-title" title={t.toolsTitle}>
          <Workbench>
            {halves.map(({ title, tools }, half) => (
              <WorkHalf key={title} id={`students-half-${half}`} title={title}>
                <ul role="list" className={cn(k.rows, "-mb-4 *:last:border-b-0")}>
                  {tools.map((tool) => (
                    <li key={tool.key}>
                      <IntentLink
                        href={tool.href}
                        className="group -mx-3 flex items-start justify-between gap-6 rounded-xl px-3 py-4"
                      >
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[15px]/6 font-medium text-ink">
                            {t.tools[tool.key].title}
                          </span>
                          <span className="text-[14px]/[1.5] text-pretty text-muted">
                            {fmt(t.tools[tool.key].text, values)}
                          </span>
                        </span>
                        <Icon
                          name="arrow"
                          className="mt-1 text-subtle transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-ink"
                        />
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </WorkHalf>
            ))}
          </Workbench>
        </ToolSection>
        <section
          id="career-centres"
          aria-labelledby="career-centres-title"
          className="grid gap-x-12 gap-y-6 lg:grid-cols-2 lg:items-start"
        >
          <div>
            <h2 id="career-centres-title" className={k.h2}>
              {t.centres.title}
            </h2>
            <p className={cn(k.lead, "mt-4")}>{fmt(t.centres.intro, { brand: BRAND.name })}</p>
            <p className={cn(k.lead, "mt-4")}>
              {rich(t.centres.contact, { link: email }, { email: BRAND.supportEmail })}
            </p>
          </div>
          <Workbench wide>
            <CentreBlurb
              title={t.centres.blurbTitle}
              text={blurb}
              hint={t.centres.blurbHint}
              words={t.centres}
            />
          </Workbench>
        </section>
        <ToolSection id="students-faq-title" title={t.faqTitle}>
          <FaqColumns items={faq} />
        </ToolSection>
        <ToolClosing
          titleId="students-end-title"
          title={t.closing.title}
          art={t.closing.otto}
          note={t.closing.note}
          href={href(ROUTES.studio)}
          action={t.action}
          variant="primary"
        />
        <MoreTools frame={frame} />
      </div>
    </>
  );
}
