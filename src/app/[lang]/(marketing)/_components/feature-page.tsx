import type { ReactNode } from "react";
import { Otto, type OttoPose } from "@/components/mascot/otto";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import type { ToolFrame } from "@/components/site-v2/tool-art";
import { fmt } from "@/i18n/format";
import type { Localize } from "@/i18n/pages";
import type { RelatedLink } from "@/lib/seo-pages/pages";
import {
  Band,
  Breadcrumbs,
  CheckCta,
  H2_CLASSES,
  HERO_ACTIONS_CLASSES,
  HERO_BUTTONS_CLASSES,
  HERO_NOTE_CLASSES,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
} from "../ats/_components/guide-parts";
import { type FaqItem, FaqList } from "./faq-list";
import { type Note, NoteRows } from "./note-rows";
import { PLAN_NAMES, type ProductMessages } from "./product-copy";
import { MoreTools, ToolArt } from "./section";

// The words a product page shares with llms-full.txt.
export type FeatureContent = {
  intro: string;
  featuresTitle: string;
  features: readonly Note[];
  steps: readonly Note[];
  faq: readonly FaqItem[];
};

export type FeatureAction = { href: string; label: string };

export type FeaturePageProps = {
  frame: ToolFrame;
  t: ProductMessages["common"];
  language?: string;
  href: Localize;
  path: string;
  crumb: string;
  eyebrow: string;
  title: ReactNode;
  content: FeatureContent;
  action: FeatureAction;
  planNote: string;
  check: { title: string; text: string };
  closing: { title: string; pose: OttoPose; art: string };
  related: readonly RelatedLink[];
};

function Actions({
  t,
  href,
  action,
  note,
}: Pick<FeaturePageProps, "t" | "href" | "action"> & { note: string }) {
  return (
    <div className={HERO_ACTIONS_CLASSES}>
      <div className={HERO_BUTTONS_CLASSES}>
        <IntentLink
          href={href(action.href)}
          className={siteButton({ size: "lg", className: "w-full sm:w-auto" })}
        >
          {action.label}
          <Icon name="arrow" />
        </IntentLink>
        <IntentLink
          href={href(ROUTES.pricing)}
          className={siteButton({ variant: "ghost", size: "lg", className: "w-full sm:w-auto" })}
        >
          {fmt(t.seePlan, { pro: PLAN_NAMES.pro })}
        </IntentLink>
      </div>
      <p className={HERO_NOTE_CLASSES}>{note}</p>
    </div>
  );
}

function ClosingPanel({
  href,
  closing,
  action,
  note,
}: Pick<FeaturePageProps, "href" | "closing" | "action"> & { note: string }) {
  return (
    <section aria-labelledby="feature-end-title" className={k.cta}>
      <Otto pose={closing.pose} size={144} title={closing.art} className={k.ctaOtto} />
      <h2 id="feature-end-title" className={k.ctaTitle}>
        {closing.title}
      </h2>
      <IntentLink
        href={href(action.href)}
        className={siteButton({ size: "lg", className: "max-sm:mt-3 max-sm:w-full" })}
      >
        {action.label}
        <Icon name="arrow" />
      </IntentLink>
      <p className="max-w-prose text-sm/6 text-pretty text-subtle">{note}</p>
    </section>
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
  content,
  action,
  planNote,
  check,
  closing,
  related,
  language,
}: FeaturePageProps) {
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        back={frame.back}
        language={language}
        label={t.breadcrumb}
        crumbs={[
          { name: t.home, path: href(ROUTES.home) },
          { name: crumb, path: href(path) },
        ]}
      />
      <PageIntro art={<ToolArt src={frame.art} />} eyebrow={eyebrow} title={title}>
        <p>{content.intro}</p>
      </PageIntro>
      <Actions t={t} href={href} action={action} note={planNote} />

      <Band />

      <section aria-labelledby="features-title">
        <h2 id="features-title" className={H2_CLASSES}>
          {content.featuresTitle}
        </h2>
        <NoteRows notes={content.features} className="mt-8" />
      </section>

      <section aria-labelledby="steps-title" className="mt-16">
        <h2 id="steps-title" className={H2_CLASSES}>
          {t.howItWorks}
        </h2>
        <NoteRows notes={content.steps} numbered className="mt-8" />
      </section>

      <CheckCta className="mt-16" title={check.title} labels={t.checkButtons} href={href}>
        {check.text}
      </CheckCta>

      <section
        aria-labelledby="feature-faq-title"
        className="mt-16 grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]"
      >
        <h2 id="feature-faq-title" className={H2_CLASSES}>
          {t.questions}
        </h2>
        <FaqList items={content.faq} />
      </section>

      <Band />

      <ClosingPanel href={href} closing={closing} action={action} note={planNote} />

      <MoreTools frame={frame} className="mt-16" />

      <RelatedLinks className="mt-16" title={t.keepReading} links={related} />
    </div>
  );
}
