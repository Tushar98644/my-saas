import type { ReactNode } from "react";
import type { OttoPose } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import { IntentLink } from "@/components/site/intent-link";
import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { ART_HEIGHT, ART_WIDTH, type ToolFrame } from "@/components/site-v2/tool-art";
import { cn } from "@/lib/utils";
import { displayItalic } from "./display-italic";
import { type FaqItem, FaqList } from "./faq-list";

// Every section's title, in the board's title face.
export const SECTION_TITLE_CLASSES = k.h2 ?? "";
// A title beside its content, as on the board: a narrow column for the title, the rest for what it names.
export const SIDE_CLASSES =
  "grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start";

// A page's sections in one column, parted by hairlines.
export function Frames({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(k.row, className)}>{children}</div>;
}

export function FrameGap() {
  return <div aria-hidden="true" className={k.gap} />;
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

// A title in one framed row, its cells (a list with k.cells) in the next.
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
        <div className={cn(k.gc, "pb-4")}>
          <h2 id={id} className={titleClassName}>
            {title}
          </h2>
        </div>
      </div>
      <div className={cn(k.fr, "pb-(--py)")}>{children}</div>
    </section>
  );
}

// The way back to Tools, just above a tool's title, so the title still lines up with the board's.
export function ToolBack({ back }: { back: ToolFrame["back"] }) {
  return (
    <a href={back.href} data-tool-back="" className={k.back}>
      <Icon name="chev" className={k.iSm} />
      {back.label}
    </a>
  );
}

// A tool's own pen picture, at the right of its title; phones leave it out.
export function ToolArt({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img className={k.heroArt} src={src} width={ART_WIDTH} height={ART_HEIGHT} alt="" />
  );
}

// A tool's page title, kept short so the tool under it shows on the first screen.
export function ToolHero({
  frame,
  eyebrow,
  title,
  titleEm,
  children,
}: {
  frame?: ToolFrame;
  eyebrow: string;
  title: string;
  titleEm: string;
  children: ReactNode;
}) {
  return (
    <header className={cn("container-page", k.hero, frame && k.heroBack)}>
      <div className={k.heroText}>
        {frame ? <ToolBack back={frame.back} /> : null}
        <h1 className={k.h1}>
          {title} <em className={displayItalic.className}>{titleEm}</em>
        </h1>
        <p className={k.lead}>{children}</p>
        <p className={k.eyebrow}>{eyebrow}</p>
      </div>
      {frame ? <ToolArt src={frame.art} /> : null}
    </header>
  );
}

// Three more tools at the end of a tool's page, and the way to all of them.
export function MoreTools({ frame, className }: { frame: ToolFrame; className?: string }) {
  return (
    <section aria-labelledby="more-tools-title" className={className}>
      <div className={k.moreHead}>
        <h2 id="more-tools-title" className={k.h2}>
          {frame.title}
        </h2>
        <a href={frame.back.href} className={k.link}>
          {frame.all}
        </a>
      </div>
      <ul role="list" className={k.more}>
        {frame.more.map((tool) => (
          <li key={tool.href}>
            <IntentLink href={tool.href}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
              <img src={tool.art} width={ART_WIDTH} height={ART_HEIGHT} alt="" loading="lazy" />
              <span>
                <b>{tool.name}</b>
                <span>{tool.text}</span>
              </span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The tool itself, on one white card under the title: on a wide screen what you fill in is on the left and what you
// get on the right, so the answer shows without scrolling.
export function ToolStage({ children }: { children: ReactNode }) {
  return (
    <div className={cn(k.wrap, "pb-(--py)")}>
      <div className={cn(k.pnl, k.stage)}>{children}</div>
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
    <FramedSection labelledBy={id} className={SIDE_CLASSES}>
      <h2 id={id} className={titleClassName}>
        {title}
      </h2>
      <FaqList items={items} />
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
  // Hidden on phones, for an action they can't take there (installing Otto for Chrome).
  desktopOnly?: boolean;
  // On a tool's page: three more tools under it.
  frame?: ToolFrame;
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
  desktopOnly = false,
  frame,
}: ClosingCtaProps) {
  const closing = (
    <section aria-labelledby={titleId} className={frame ? undefined : "container-page py-(--py)"}>
      <div className={k.cta}>
        <OttoClient pose={pose} size={144} title={art} className={k.ctaOtto} />
        <h2 id={titleId} className={k.ctaTitle}>
          {title}
        </h2>
        <IntentLink
          href={href}
          className={siteButton({
            variant,
            size: "lg",
            className: cn("max-sm:mt-3 max-sm:w-full", desktopOnly && "max-sm:hidden"),
          })}
        >
          {action}
          <Icon name="arrow" />
        </IntentLink>
        {note ? <p className="max-w-prose text-sm/6 text-pretty text-muted">{note}</p> : null}
      </div>
    </section>
  );
  if (!frame) return closing;
  return (
    <div className="container-page flex flex-col gap-11 pt-(--py) pb-24">
      {closing}
      <MoreTools frame={frame} />
    </div>
  );
}
