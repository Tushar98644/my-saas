import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import type { ToolFrame } from "@/components/site/tool-art";
import { appUrl } from "@/lib/env";
import { type Crumb, breadcrumbJsonLd } from "@/content/json-ld";
import type { RelatedLink } from "@/content/pages";
import { cn } from "@/lib/utils";
import { BandCard } from "./note-rows";

export const H2_CLASSES = k.h2;
export { LINK_CLASSES } from "./section";

export function Band({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("my-12 border-t border-border", className)} />;
}

const CRUMB_LINK =
  "inline-flex min-h-7 items-center rounded-sm transition-colors hover:text-ink max-sm:min-h-11";

export function Breadcrumbs({
  crumbs,
  label = "Breadcrumb",
  language,
  back,
}: {
  crumbs: readonly Crumb[];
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
  art?: ReactNode;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
};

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

export const HERO_BUTTONS_CLASSES =
  "flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center";

export function RelatedLinks({ title, links }: { title: string; links: readonly RelatedLink[] }) {
  return (
    <BandCard id="related-title" title={title}>
      <ul role="list" className="grid lg:grid-cols-2">
        {links.map((link) => (
          <li
            key={link.href}
            className="border-t border-border first:border-t-0 lg:odd:border-r lg:last:odd:col-span-2 lg:last:odd:border-r-0 lg:nth-2:border-t-0"
          >
            <IntentLink
              href={link.href}
              className="group flex h-full items-center justify-between gap-6 px-7 py-4.5 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent max-sm:px-4.5"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px]/6 font-semibold text-ink decoration-1 underline-offset-3 group-hover:underline">
                  {link.title}
                </span>
                <span className="text-[14.5px]/[1.45] text-pretty text-muted">{link.text}</span>
              </span>
              <Icon
                name="arrow"
                className="flex-none text-subtle transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </IntentLink>
          </li>
        ))}
      </ul>
    </BandCard>
  );
}
