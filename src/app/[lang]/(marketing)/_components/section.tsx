import Link from "next/link";
import type { ReactNode } from "react";
import type { OttoPose } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import { IntentLink } from "@/components/site/intent-link";
import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { cn } from "@/lib/utils";
import { displayItalic } from "./display-italic";
import { type FaqItem, FaqList } from "./faq-list";

// Below the fold: the browser skips laying out and painting it until it nears the screen.
export const LAZY_SECTION = "[content-visibility:auto] data-rendered:[content-visibility:visible]";

// A lazy section clips its paint, so a section with no bottom padding gets room for a focus ring.
const EDGE_ROOM = "pb-2 -mb-2";

// Only Otto's looping SVG parts: one-shot entrances still finish while off screen, as before.
export const PAUSE_OFFSCREEN = "data-offscreen:[&_svg_*]:[animation-play-state:paused]!";

export type SectionProps = {
  id?: string;
  labelledBy: string;
  className?: string;
  // Below the fold: contain-intrinsic-size classes holding the section's height until it renders.
  lazySize?: string;
  animated?: boolean;
  children: ReactNode;
};

export function Section({
  id,
  labelledBy,
  className,
  lazySize,
  animated = false,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-lazy={lazySize ? "" : undefined}
      data-pause={animated ? "" : undefined}
      className={cn(
        "scroll-mt-16 pt-24 sm:pt-32",
        lazySize && [LAZY_SECTION, EDGE_ROOM, lazySize],
        animated && PAUSE_OFFSCREEN,
        className,
      )}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}

export type SectionHeaderProps = {
  id: string;
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  align?: "center" | "start";
  className?: string;
};

// The kit's section heading (kit.module.css .h2) as utilities, so a page's own classes still win.
export const SECTION_TITLE_CLASSES =
  "text-[32px]/[1.08] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-5xl/[1.05]";

export function SectionHeader({
  id,
  eyebrow,
  title,
  children,
  align = "start",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex max-w-2xl flex-col",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow ? <p className={cn(k.eyebrow, "mb-6")}>{eyebrow}</p> : null}
      <h2 id={id} className={SECTION_TITLE_CLASSES}>
        {title}
      </h2>
      {children ? <p className={cn(k.lead, "mt-5 max-w-prose")}>{children}</p> : null}
    </div>
  );
}

export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={siteButton({ variant: "ghost", className: "mt-8 self-start" })}>
      {children}
      <Icon name="arrow" />
    </Link>
  );
}

export type MomentCaptionProps = {
  title: ReactNode;
  children: ReactNode;
  titleAs?: "h3" | "p";
  titleId?: string;
  otto?: ReactNode;
};

export function MomentCaption({
  title,
  children,
  titleAs: Title = "p",
  titleId,
  otto,
}: MomentCaptionProps) {
  const name = (
    <Title id={titleId} className="text-lg/7 font-semibold tracking-[-0.015em] text-ink">
      {title}
    </Title>
  );
  return (
    <div className="mt-6 grid gap-2 sm:grid-cols-2 sm:gap-8">
      {otto ? (
        <div className="flex items-center gap-3">
          <span aria-hidden className="shrink-0">
            {otto}
          </span>
          {name}
        </div>
      ) : (
        name
      )}
      <p className="text-[15px]/[1.6] text-muted">{children}</p>
    </div>
  );
}

// The home page's square grid: framed rows between the side rails, with hatched gaps between them.
export function Frames({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(k.row, className)}>{children}</div>;
}

export function FrameGap({ top = false }: { top?: boolean }) {
  return <div aria-hidden="true" className={cn(k.fr, k.gap, k.hatch, k.xr, top && k.top)} />;
}

export function FramedSection({
  id,
  labelledBy,
  className,
  children,
}: {
  id?: string;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={k.fr}>
      <div className={cn(k.gc, className)}>{children}</div>
    </section>
  );
}

// Hairline cells as a framed row's whole content: the frame draws the bottom rule and the right rail.
export const FRAME_CELLS = "-mr-px border-y-0";

// A title in one framed row, its hairline cells (a list with k.cells and FRAME_CELLS) in the next.
export function FramedCells({
  id,
  title,
  titleClassName = SECTION_TITLE_CLASSES,
  children,
}: {
  id: string;
  title: ReactNode;
  titleClassName?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className={k.fr}>
        <div className={k.gc}>
          <h2 id={id} className={titleClassName}>
            {title}
          </h2>
        </div>
      </div>
      <div className={k.fr}>{children}</div>
    </section>
  );
}

// A free tool's centred page title, kept short so the tool under it shows on the first screen.
export function ToolHero({
  eyebrow,
  title,
  titleEm,
  children,
}: {
  eyebrow: string;
  title: string;
  titleEm: string;
  children: ReactNode;
}) {
  return (
    <header className={cn("container-page", k.hero, k.heroCenter, "py-12")}>
      <p className={k.eyebrow}>{eyebrow}</p>
      <h1 className={cn(k.h1, "max-w-4xl")}>
        {title} <em className={displayItalic.className}>{titleEm}</em>
      </h1>
      <p className={cn(k.lead, "max-w-160")}>{children}</p>
    </header>
  );
}

// The tool itself, on the kit's dotted panel in the first framed row under the hero.
export function ToolStage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(k.fr, k.top)}>
      <div className="px-3 py-6 sm:px-8 sm:py-10 lg:px-10">
        <div className={cn(k.pnl, "p-3 sm:p-6 lg:p-10")}>
          <div className={className}>{children}</div>
        </div>
      </div>
    </div>
  );
}

// Questions beside their title, as one framed row.
export function FaqSection({
  id,
  title,
  items,
  titleClassName = SECTION_TITLE_CLASSES,
}: {
  id: string;
  title: ReactNode;
  items: readonly FaqItem[];
  titleClassName?: string;
}) {
  return (
    <FramedSection labelledBy={id} className="grid gap-10 lg:grid-cols-3 lg:gap-12">
      <h2 id={id} className={titleClassName}>
        {title}
      </h2>
      <FaqList items={items} className="lg:col-span-2" />
    </FramedSection>
  );
}

export type ClosingCtaProps = {
  titleId: string;
  title: ReactNode;
  pose: OttoPose;
  art: string;
  href: string;
  action: ReactNode;
  note?: ReactNode;
  // ghost when the page's own tool above is its main action.
  variant?: "primary" | "ghost";
};

export function ClosingCta({
  titleId,
  title,
  pose,
  art,
  href,
  action,
  note,
  variant = "primary",
}: ClosingCtaProps) {
  return (
    <section aria-labelledby={titleId} className="container-page py-24 sm:py-32">
      <div className={k.cta}>
        <OttoClient pose={pose} size={144} title={art} className="size-28 sm:size-36" />
        <h2 id={titleId} className={cn(k.ctaTitle, "mt-8")}>
          {title}
        </h2>
        <IntentLink
          href={href}
          className={siteButton({ variant, size: "lg", className: "mt-10 w-full sm:w-auto" })}
        >
          {action}
          <Icon name="arrow" />
        </IntentLink>
        {note ? <p className="mt-4 max-w-prose text-sm/6 text-pretty text-muted">{note}</p> : null}
      </div>
    </section>
  );
}
