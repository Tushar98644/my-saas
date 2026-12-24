import type { ReactNode } from "react";
import type { OttoPose } from "@/components/mascot/otto";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { JsonLd } from "@/components/site/json-ld";
import { appUrl } from "@/lib/env";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { PAINT_CLASS, type ToolFrame } from "@/components/site/tool-art";
import { fmt } from "@/i18n/format";
import type { Localize } from "@/i18n/pages";
import { cn } from "@/lib/utils";
import type { RelatedLink } from "@/content/pages";
import { SEO_PATHS } from "@/content/paths";
import { HERO_BUTTONS_CLASSES, RelatedLinks } from "./guide-parts";
import type { FaqItem } from "./faq-list";
import { type Note, NoteCard } from "./note-rows";
import { PLAN_NAMES, type ProductMessages } from "./product-copy";
import { MoreTools, TOOL_BODY, ToolCard, ToolClosing, ToolHero, ToolQuestions } from "./section";

export type FeatureContent = {
  intro: string;
  featuresTitle: string;
  features: readonly Note[];
  steps: readonly Note[];
  faq: readonly FaqItem[];
};

export const TOOL_COLUMNS =
  "grid gap-5 max-sm:gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-stretch";
export const SOFT_BUTTON = siteButton({
  variant: "quiet",
  className:
    "h-auto min-h-11 bg-(--soft) px-5 py-2.5 text-center text-[15px]/[1.3] font-semibold whitespace-normal text-(--deep) hover:bg-ink hover:text-white",
});

type FeatureAction = { href: string; label: string };

export type FeaturePageProps = {
  frame: ToolFrame;
  t: ProductMessages["common"];
  language?: string;
  href: Localize;
  path: string;
  crumb: string;
  eyebrow: string;
  title: ReactNode;
  stage?: ReactNode;
  content: FeatureContent;
  action: FeatureAction;
  planNote: string;
  check: { title: string; text: string };
  closing: { title: string; note: string; pose: OttoPose; art: string };
  related: readonly RelatedLink[];
};

export function Notes({ notes, numbered = false }: { notes: readonly Note[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List
      role="list"
      className={cn(
        k.rows,
        "in-data-card:-my-4 in-data-card:border-t-0 in-data-card:*:last:border-b-0",
      )}
    >
      {notes.map(({ title, text }, index) => (
        <li key={title} className="flex flex-col gap-0.5 py-4">
          <h3 className="text-[16px]/6 font-semibold text-ink">
            {numbered ? `${index + 1}. ` : null}
            {title}
          </h3>
          <p className={k.body}>{text}</p>
        </li>
      ))}
    </List>
  );
}

export function FeaturePage({
  frame,
  t,
  href,
  path,
  crumb,
  eyebrow,
  title,
  stage,
  content,
  action,
  planNote,
  check,
  closing,
  related,
  language,
}: FeaturePageProps) {
  const crumbs = [
    { name: t.home, path: href(ROUTES.home) },
    { name: crumb, path: href(path) },
  ];
  return (
    <div className={PAINT_CLASS[frame.paint]}>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), language)} />
      <ToolHero
        frame={frame}
        eyebrow={eyebrow}
        privacy={planNote}
        title={title}
        actions={
          <div className={cn(HERO_BUTTONS_CLASSES, "mt-5")}>
            <IntentLink
              href={href(action.href)}
              className={siteButton({ size: "lg", className: "w-full sm:w-auto" })}
            >
              {action.label}
              <Icon name="arrow" />
            </IntentLink>
            <IntentLink
              href={href(ROUTES.pricing)}
              className={siteButton({
                variant: "quiet",
                size: "lg",
                className: "w-full sm:w-auto",
              })}
            >
              {fmt(t.seePlan, { pro: PLAN_NAMES.pro })}
            </IntentLink>
          </div>
        }
      >
        {content.intro}
      </ToolHero>
      <div className={cn("container-page", TOOL_BODY)}>
        {stage}
        <NoteCard
          id="features-title"
          title={content.featuresTitle}
          notes={content.features}
          columns
        />
        <div className={TOOL_COLUMNS}>
          <NoteCard id="steps-title" title={t.howItWorks} notes={content.steps} numbered />
          <ToolCard id="check-cta-title" title={check.title} className={PAINT_CLASS.blue}>
            <p className={k.body}>{check.text}</p>
            <div className="mt-4.5 flex flex-wrap gap-2.5">
              {[
                { path: SEO_PATHS.jobMatch, label: t.checkButtons.match },
                { path: ROUTES.studio, label: t.checkButtons.check },
              ].map(({ path: to, label }) => (
                <IntentLink key={to} href={href(to)} className={SOFT_BUTTON}>
                  {label}
                </IntentLink>
              ))}
            </div>
          </ToolCard>
        </div>
        <ToolQuestions id="feature-faq-title" title={t.questions} items={content.faq}>
          <ToolClosing
            titleId="feature-end-title"
            title={closing.title}
            art={closing.art}
            note={closing.note}
            href={href(action.href)}
            action={action.label}
            variant="primary"
          />
        </ToolQuestions>
        <MoreTools frame={frame} />
        <RelatedLinks title={t.keepReading} links={related} />
      </div>
    </div>
  );
}
