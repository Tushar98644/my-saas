import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import type { Localize } from "@/i18n/pages";
import { appUrl } from "@/lib/env";
import { type Crumb, breadcrumbJsonLd } from "@/lib/seo-pages/json-ld";
import type { RelatedLink } from "@/lib/seo-pages/pages";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";

export const PAGE_CLASSES = "container-page pt-8 pb-24 sm:pt-12 sm:pb-32";
export const H2_CLASSES =
  "text-[28px]/[1.1] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-4xl/[1.08]";
export const LINK_CLASSES =
  "rounded-sm font-medium text-ink underline decoration-(--line-2) underline-offset-4 transition-colors hover:decoration-ink";
// The kit's page title (kit.module.css .h1) as utilities, so a page's own classes still win.
export const H1_CLASSES =
  "text-[40px]/[1.04] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-6xl/[1.03]";
export const H3_CLASSES = "text-[17px]/7 font-semibold tracking-[-0.015em] text-pretty text-ink";
export const INTRO_CLASSES = "mt-4 max-w-prose text-[17px]/[1.6] text-pretty text-muted";
export const TEXT_CLASSES = "max-w-prose text-[15px]/[1.65] text-pretty text-muted";

// The home page's hatched band, rail to rail across the page column, between a page's major parts.
export function Band({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        k.gap,
        k.hatch,
        k.xr,
        "relative mx-[calc(var(--px)*-1)] my-20 border-y border-border sm:my-24",
        className,
      )}
    />
  );
}

export type LinkCard = { href: string; title: string; text?: string; meta?: string };

// Hairline cells from rail to rail across a page column (container-page or a framed row's cell).
export const CELLS_BLEED = "-mx-(--px)";

// A grid of hairline cells, each one link: the title with an arrow, its text, then an optional mono note.
export function LinkCards({
  cards,
  className,
}: {
  cards: readonly LinkCard[];
  className?: string;
}) {
  return (
    <ul
      role="list"
      className={cn(k.cells, CELLS_BLEED, "sm:grid-cols-2 lg:grid-cols-3", className)}
    >
      {cards.map((card) => (
        <li key={card.href}>
          <IntentLink href={card.href} className={cn(k.cp, k.cl, "group")}>
            <span className="flex items-start justify-between gap-4">
              <span className={cn(k.ct, "block")}>{card.title}</span>
              <Icon
                name="arrow"
                className="mt-1 size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </span>
            {card.text ? <span className={cn(k.cbd, "block")}>{card.text}</span> : null}
            {card.meta ? <span className={cn(k.km, "mt-auto block pt-4")}>{card.meta}</span> : null}
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}

// Labels default to English for the guides (P5); translated pages pass their own, and their links through href().
export function Breadcrumbs({
  crumbs,
  label = "Breadcrumb",
  language,
}: {
  crumbs: readonly Crumb[];
  label?: string;
  language?: string;
}) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), language)} />
      <nav aria-label={label}>
        <ol className={cn(k.crumbs, "justify-center")}>
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={crumb.path}>
                {current ? (
                  <span aria-current="page">{crumb.name}</span>
                ) : (
                  <>
                    <IntentLink href={crumb.path} className="max-sm:min-h-11">
                      {crumb.name}
                    </IntentLink>
                    <Icon name="chev" className={k.iSm} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

export type PageIntroProps = {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
};

// A page's centred title block, as on the home page; legal pages and long reads keep their own.
export function PageIntro({ eyebrow, title, children, className }: PageIntroProps) {
  return (
    <header
      className={cn(
        "mx-auto mt-10 flex max-w-4xl flex-col items-center text-center sm:mt-16",
        className,
      )}
    >
      <p className={cn(k.eyebrow, "mb-6")}>{eyebrow}</p>
      <h1 className={H1_CLASSES}>{title}</h1>
      {children ? (
        <div className={cn(k.lead, "mt-6 flex max-w-160 flex-col gap-3")}>{children}</div>
      ) : null}
    </header>
  );
}

// A centred hero's buttons and small print, under PageIntro.
export const HERO_ACTIONS_CLASSES = "mt-8 flex flex-col items-center gap-4 text-center";
export const HERO_BUTTONS_CLASSES =
  "flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-center";
export const HERO_NOTE_CLASSES = "max-w-prose text-sm/6 text-pretty text-subtle";

export type CheckCtaProps = {
  title?: string;
  children?: ReactNode;
  className?: string;
} & CheckButtonsProps;

export function CheckCta({
  title = "See how your resume reads",
  children = "Compare your resume with a job post, or see the text hiring software pulls from your file. Both are free, with no card.",
  className,
  labels,
  href,
}: CheckCtaProps) {
  return (
    <section
      aria-labelledby="check-cta-title"
      className={cn(k.cta, k.ctaStart, "px-6 py-12 sm:px-12 sm:py-16", className)}
    >
      <h2 id="check-cta-title" className={H2_CLASSES}>
        {title}
      </h2>
      <p className={cn(k.body, "mt-4 max-w-prose text-base/7")}>{children}</p>
      <CheckButtons className="mt-8" labels={labels} href={href} />
    </section>
  );
}

type CheckButtonsProps = {
  labels?: { match: string; check: string };
  href?: Localize;
};

const ENGLISH_CHECK_LABELS = { match: "Match my resume to a job", check: "Check my resume" };

function CheckButtons({
  className,
  labels = ENGLISH_CHECK_LABELS,
  href = (path) => path,
}: { className?: string } & CheckButtonsProps) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center", className)}>
      <IntentLink
        href={href(SEO_PATHS.jobMatch)}
        className={siteButton({ size: "lg", className: "w-full sm:w-auto" })}
      >
        {labels.match}
        <Icon name="arrow" />
      </IntentLink>
      <IntentLink
        href={href(ROUTES.studio)}
        className={siteButton({ variant: "ghost", size: "lg", className: "w-full sm:w-auto" })}
      >
        {labels.check}
      </IntentLink>
    </div>
  );
}

export function RelatedLinks({
  title = "Keep reading",
  links,
  className,
}: {
  title?: string;
  links: readonly RelatedLink[];
  className?: string;
}) {
  return (
    <section aria-labelledby="related-title" className={className}>
      <h2 id="related-title" className={H2_CLASSES}>
        {title}
      </h2>
      <ul role="list" className={cn(k.rows, "mt-8")}>
        {links.map((link) => (
          <li key={link.href}>
            <IntentLink
              href={link.href}
              className="group flex min-h-16 items-center justify-between gap-6 rounded-lg py-5"
            >
              <span className="flex flex-col gap-1">
                <span className="text-[17px]/7 font-semibold tracking-[-0.015em] text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-(--line-2)">
                  {link.title}
                </span>
                <span className="text-[15px]/[1.6] text-pretty text-muted">{link.text}</span>
              </span>
              <Icon
                name="arrow"
                className="size-5 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
