import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// The public pages' type (site-v2 kit .h2, .lead), sized for the app.
export const PAGE_TITLE =
  "text-[2rem]/[1.08] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-5xl/[1.04]";
const PHRASE = "text-subtle";
const LEAD = "mt-4 max-w-[38rem] text-base/7 text-pretty text-muted sm:text-[length:var(--text-17,1.0625rem)]/7";

// A small mono label, as on the home page's cards (kit .km).
export const CARD_LABEL =
  "font-mono text-[11px]/4 font-medium tracking-[0.08em] text-subtle uppercase";

// A page's title block: the display title, its dim second phrase or a lead, actions at the end.
export function PageHeader({
  title,
  phrase,
  lead,
  eyebrow,
  before,
  actions,
  titleClassName,
  className,
  children,
}: {
  title: ReactNode;
  phrase?: ReactNode;
  lead?: ReactNode;
  eyebrow?: ReactNode;
  before?: ReactNode;
  actions?: ReactNode;
  titleClassName?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-2 lg:pb-4">
        <div className="flex min-w-0 flex-[1_1_28rem] flex-col">
          {before}
          {eyebrow ? <div className="mb-4">{eyebrow}</div> : null}
          <h1 className={cn(PAGE_TITLE, titleClassName)}>{title}</h1>
          {phrase ? <p className={cn(PAGE_TITLE, PHRASE, "max-w-[24em]")}>{phrase}</p> : null}
          {typeof lead === "string" ? (
            <p className={LEAD}>{lead}</p>
          ) : lead ? (
            <div className={LEAD}>{lead}</div>
          ) : null}
          {children}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
