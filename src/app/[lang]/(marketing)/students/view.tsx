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
import { displayItalic } from "@/components/marketing/display-italic";
import { freeFormats } from "@/components/marketing/product-copy";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  FramedCells,
  FramedSection,
  Frames,
} from "@/components/marketing/section";
import {
  Breadcrumbs,
  H2_CLASSES,
  HERO_ACTIONS_CLASSES,
  HERO_NOTE_CLASSES,
  LINK_CLASSES,
  PageIntro,
} from "@/components/marketing/guide-parts";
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
  // Each tool's own page; the job cards live in the app, behind a free account.
  const tools: { key: keyof typeof t.tools; href: string; account: boolean }[] = [
    { key: "checker", href: href(RESUME_CHECKER_PAGE.path), account: false },
    { key: "jobs", href: ROUTES.dashboardJobs, account: true },
    { key: "tailor", href: href(RESUME_BUILDER_PAGE.path), account: true },
    { key: "tracker", href: href(TRACKER_PAGE.path), account: true },
    { key: "templates", href: href(RESUME_TEMPLATES_PAGE.path), account: false },
    { key: "example", href: href(examplePath("new-grad")), account: false },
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
  return (
    <>
      <div className="container-page pt-0.5 pb-6">
        <Breadcrumbs
          language={locale}
          label={product.common.breadcrumb}
          crumbs={[
            { name: product.common.home, path: href(ROUTES.home) },
            { name: t.crumb, path: href(PATH) },
          ]}
        />
        <PageIntro
          eyebrow={t.eyebrow}
          title={
            <>
              {t.title} <em className={displayItalic.className}>{t.titleEm}</em>
            </>
          }
        >
          <p>{t.intro}</p>
        </PageIntro>
        <div className={HERO_ACTIONS_CLASSES}>
          <IntentLink
            href={href(ROUTES.studio)}
            className={siteButton({ size: "lg", className: "w-full sm:w-auto" })}
          >
            {t.action}
            <Icon name="arrow" />
          </IntentLink>
          <p className={HERO_NOTE_CLASSES}>{t.actionNote}</p>
        </div>
      </div>

      <Frames>
        <FrameGap />
        <FramedCells id="students-free-title" title={t.toolsTitle} titleClassName={H2_CLASSES}>
          <ul role="list" className={cn(k.cells, "sm:grid-cols-2 lg:grid-cols-3")}>
            {tools.map((tool) => (
              <li key={tool.key}>
                <IntentLink href={tool.href} className={cn(k.cell, k.cellLink, "group")}>
                  <span className="flex items-start justify-between gap-3">
                    <span className={k.cellTitle}>{t.tools[tool.key].title}</span>
                    <Icon
                      name="arrow"
                      className="mt-1 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                  </span>
                  <span className={k.cellText}>{fmt(t.tools[tool.key].text, values)}</span>
                  <span className={cn(k.note, "mt-auto pt-4")}>
                    {tool.account ? t.freeAccount : t.noAccount}
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </FramedCells>
        <FrameGap />
        <FramedSection id="career-centres" labelledBy="career-centres-title">
          <h2 id="career-centres-title" className={H2_CLASSES}>
            {t.centres.title}
          </h2>
          <p className={cn(k.lead, "mt-2 max-w-prose")}>
            {fmt(t.centres.intro, { brand: BRAND.name })}
          </p>
          <h3 className="mt-10 text-[14px]/[1.4] font-medium text-ink">{t.centres.blurbTitle}</h3>
          <blockquote className="mt-3 max-w-prose rounded-xl bg-surface px-5 py-4 text-[15px]/7 text-pretty text-ink shadow-(--sh-1) ring-1 ring-(--line) select-all">
            <p>{blurb}</p>
          </blockquote>
          <p className="mt-3 max-w-prose text-sm/6 text-subtle">{t.centres.blurbHint}</p>
          <p className="mt-8 max-w-prose text-[15px]/7 text-pretty text-muted">
            {rich(t.centres.contact, { link: email }, { email: BRAND.supportEmail })}
          </p>
        </FramedSection>
        <FrameGap />
        <FaqSection
          id="students-faq-title"
          title={t.faqTitle}
          items={faq}
          titleClassName={H2_CLASSES}
        />
        <FrameGap />
      </Frames>
      <ClosingCta
        titleId="students-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={ROUTES.studio}
        action={t.action}
        note={t.closing.note}
      />
    </>
  );
}
