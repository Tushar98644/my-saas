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
import type { ToolFrame } from "@/components/site/tool-art";
import { fmt } from "@/i18n/format";
import type { Localize } from "@/i18n/pages";
import { cn } from "@/lib/utils";
import type { RelatedLink } from "@/content/pages";
import { CheckCta, HERO_BUTTONS_CLASSES, RelatedLinks } from "./guide-parts";
import { FaqColumns, type FaqItem } from "./faq-list";
import type { Note } from "./note-rows";
import { PLAN_NAMES, type ProductMessages } from "./product-copy";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "./section";

// The words a product page shares with llms-full.txt.
export type FeatureContent = {
  intro: string;
  featuresTitle: string;
  features: readonly Note[];
  steps: readonly Note[];
  faq: readonly FaqItem[];
};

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
  // The product itself, drawn with an example, straight under the title.
  stage?: ReactNode;
  content: FeatureContent;
  action: FeatureAction;
  planNote: string;
  check: { title: string; text: string };
  closing: { title: string; note: string; pose: OttoPose; art: string };
  related: readonly RelatedLink[];
};

// Notes in one of the page's two halves: each title over its text, between hairlines.
export function Notes({ notes, numbered = false }: { notes: readonly Note[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List role="list" className={k.rows}>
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

// A product page in the same frame as the tools' own (tool-page.tsx): the title block with the page's buttons, what it
// does beside how it works, the free checks, its questions, then one line with a button and three more tools.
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
    <>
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
                variant: "ghost",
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
      <div className="container-page flex flex-col gap-14 pt-8 pb-16 max-sm:gap-10 max-sm:pt-5 max-sm:pb-12">
        {stage}
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <ToolSection id="features-title" title={content.featuresTitle}>
            <Notes notes={content.features} />
          </ToolSection>
          <ToolSection id="steps-title" title={t.howItWorks}>
            <Notes notes={content.steps} numbered />
          </ToolSection>
        </div>
        <CheckCta title={check.title} labels={t.checkButtons} href={href}>
          {check.text}
        </CheckCta>
        <ToolSection id="feature-faq-title" title={t.questions}>
          <FaqColumns items={content.faq} />
        </ToolSection>
        <ToolClosing
          titleId="feature-end-title"
          title={closing.title}
          art={closing.art}
          note={closing.note}
          href={href(action.href)}
          action={action.label}
          variant="primary"
        />
        <MoreTools frame={frame} />
        <RelatedLinks title={t.keepReading} links={related} />
      </div>
    </>
  );
}
