import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import type { ToolFrame } from "@/components/site/tool-art";
import type { Localize } from "@/i18n/pages";
import { appUrl } from "@/lib/env";
import { type Crumb, breadcrumbJsonLd } from "@/content/json-ld";
import type { RelatedLink } from "@/content/pages";
import { SEO_PATHS } from "@/content/paths";
import { cn } from "@/lib/utils";

// The breadcrumbs sit just under the nav, so the title starts where the board's titles do.
export const PAGE_CLASSES = "container-page pt-0.5 pb-24";
export const H2_CLASSES = k.h2;
export { LINK_CLASSES } from "./section";
export const H3_CLASSES = "text-[17px]/7 font-semibold tracking-[-0.015em] text-pretty text-ink";
export const INTRO_CLASSES = "mt-2 max-w-prose text-base/7 text-pretty text-muted";
export const TEXT_CLASSES = "max-w-prose text-[15px]/[1.65] text-pretty text-muted";

// A hairline across the page column, between a page's major parts.
export function Band({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("my-12 border-t border-border", className)} />;
}

export type LinkCard = { href: string; title: string; text?: string; meta?: string };

// One white card of cells, each one link: the title with an arrow, its text, then an optional note.
export function LinkCards({
  cards,
  className,
}: {
  cards: readonly LinkCard[];
  className?: string;
}) {
  return (
    <ul role="list" className={cn(k.cells, "sm:grid-cols-2 lg:grid-cols-3", className)}>
      {cards.map((card) => (
        <li key={card.href}>
          <IntentLink href={card.href} className={cn(k.cell, k.cellLink, "group")}>
            <span className="flex items-start justify-between gap-4">
              <span className={cn(k.cellTitle, "block")}>{card.title}</span>
              <Icon
                name="arrow"
                className="mt-1 size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </span>
            {card.text ? <span className={cn(k.cellText, "block")}>{card.text}</span> : null}
            {card.meta ? (
              <span className={cn(k.small, "mt-auto block pt-4")}>{card.meta}</span>
            ) : null}
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}

const CRUMB_LINK =
  "inline-flex min-h-7 items-center rounded-sm transition-colors hover:text-ink max-sm:min-h-11";

// Labels default to English for the guides (P5); translated pages pass their own, and their links through href().
export function Breadcrumbs({
  crumbs,
  label = "Breadcrumb",
  language,
  back,
}: {
  crumbs: readonly Crumb[];
  // A tool's way back to Tools, shown between Home and the page.
  back?: ToolFrame["back"];
  label?: string;
  language?: string;
}) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), language)} />
      <nav aria-label={label}>
        <ol className="flex min-h-7 flex-wrap items-center gap-x-1.5 gap-y-1 text-[14px]/[1.4] text-subtle">
          {crumbs.map((crumb, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={crumb.path} className="flex items-center gap-1.5">
                {current && back ? (
                  <>
                    <a href={back.href} data-tool-back="" className={CRUMB_LINK}>
                      {back.label}
                    </a>
                    <Icon name="chev" />
                  </>
                ) : null}
                {current ? (
                  <span aria-current="page" className="text-muted">
                    {crumb.name}
                  </span>
                ) : (
                  <>
                    <IntentLink href={crumb.path} className={CRUMB_LINK}>
                      {crumb.name}
                    </IntentLink>
                    <Icon name="chev" />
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
  // On a tool's page: its pen picture at the right of the title.
  art?: ReactNode;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
};

// A page's title block, where the board's pages have theirs; legal pages and long reads keep their own.
export function PageIntro({ art, eyebrow, title, children, className }: PageIntroProps) {
  return (
    <header className={cn(k.hero, "pb-4", className)}>
      <div className={k.heroText}>
        <h1>{title}</h1>
        {children ? (
          <div className={cn(k.lead, "flex max-w-[62ch] flex-col gap-3")}>{children}</div>
        ) : null}
        <p className={k.eyebrow}>{eyebrow}</p>
      </div>
      {art}
    </header>
  );
}

// A title's buttons and small print, under PageIntro.
export const HERO_ACTIONS_CLASSES = "mt-2 flex flex-col items-start gap-3";
export const HERO_BUTTONS_CLASSES =
  "flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center";
export const HERO_NOTE_CLASSES = "max-w-prose text-sm/6 text-pretty text-subtle";

// The two free checks, offered in the middle of a product page: quieter than the page's own button.
export function CheckCta({
  title,
  labels,
  href,
  children,
}: {
  title: string;
  labels: { match: string; check: string };
  href: Localize;
  children: ReactNode;
}) {
  const checks = [
    { path: SEO_PATHS.jobMatch, label: labels.match },
    { path: ROUTES.studio, label: labels.check },
  ];
  return (
    <section
      aria-labelledby="check-cta-title"
      className={cn(
        k.panel,
        "grid gap-x-12 gap-y-4 p-6 max-sm:p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center",
      )}
    >
      <div>
        <h2 id="check-cta-title" className="font-display text-[22px]/[1.25] text-balance text-ink">
          {title}
        </h2>
        <p className={cn(k.body, "mt-1 max-w-prose")}>{children}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {checks.map(({ path, label }) => (
          <IntentLink
            key={path}
            href={href(path)}
            // As wide as the card on a phone, where a long label takes two lines.
            className={siteButton({
              variant: "ghost",
              className:
                "max-sm:h-auto max-sm:py-2.5 max-sm:text-center max-sm:leading-tight max-sm:text-balance max-sm:whitespace-normal",
            })}
          >
            {label}
          </IntentLink>
        ))}
      </div>
    </section>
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
      <ul role="list" className={cn(k.rows, "mt-4")}>
        {links.map((link) => (
          <li key={link.href}>
            <IntentLink
              href={link.href}
              className="group flex items-center justify-between gap-6 rounded-lg py-4"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px]/6 font-semibold text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-(--line-2)">
                  {link.title}
                </span>
                <span className={k.body}>{link.text}</span>
              </span>
              <Icon
                name="arrow"
                className="text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
