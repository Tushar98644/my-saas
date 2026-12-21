import type { ReactNode } from "react";
import type { OttoPose } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import { IntentLink } from "@/components/site/intent-link";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { ART_HEIGHT, ART_WIDTH, type ToolFrame } from "@/components/site/tool-art";
import { cn } from "@/lib/utils";
import { displayItalic } from "./display-italic";
import { type FaqItem, FaqList } from "./faq-list";

export const LINK_CLASSES =
  "rounded-sm font-medium text-ink underline decoration-(--line-2) underline-offset-4 transition-colors hover:decoration-ink";
// Every section's title, in the board's title face.
export const SECTION_TITLE_CLASSES = k.h2;
// A title beside its content, as on the board: a narrow column for the title, the rest for what it names.
export const SIDE_CLASSES =
  "grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start";

const FRAME = "relative mx-auto w-(--fw)";
const FRAME_BODY = "relative flex flex-col px-(--px) py-(--py)";

// A page's sections in one column, parted by hairlines.
export function Frames({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-x-clip", className)}>{children}</div>;
}

export function FrameGap() {
  return (
    <div
      aria-hidden="true"
      className="mx-[max(var(--px),calc((100%-1160px)/2))] border-t border-border"
    />
  );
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
    <section id={id} aria-labelledby={labelledBy} className={FRAME}>
      <div className={cn(FRAME_BODY, className)}>{children}</div>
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
      <div className={FRAME}>
        <div className={cn(FRAME_BODY, "pb-4")}>
          <h2 id={id} className={titleClassName}>
            {title}
          </h2>
        </div>
      </div>
      <div className={cn(FRAME, "px-(--px) pb-(--py)")}>{children}</div>
    </section>
  );
}

// The way back to Tools, just above a tool's title, so the title still lines up with the board's.
export function ToolBack({ back }: { back: ToolFrame["back"] }) {
  return (
    <a
      href={back.href}
      data-tool-back=""
      className="-mb-2 -ml-[3px] inline-flex h-7 items-center gap-1 rounded-md text-[14.5px] font-medium text-muted hover:text-ink max-sm:-mb-2.5 max-sm:h-11"
    >
      <Icon name="chev" className="rotate-180" />
      {back.label}
    </a>
  );
}

// A tool's own pen picture, at the right of its title; phones leave it out.
export function ToolArt({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img
      className="mr-5.5 h-auto w-31 max-sm:hidden"
      src={src}
      width={ART_WIDTH}
      height={ART_HEIGHT}
      alt=""
    />
  );
}

export const HERO_PAD = "pt-7.5 pb-8.5 max-sm:pt-[18px] max-sm:pb-5";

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
    <header className={cn("container-page", k.hero, HERO_PAD, frame && "pt-0.5 max-sm:pt-0")}>
      <div className={k.heroText}>
        {frame ? <ToolBack back={frame.back} /> : null}
        <h1>
          {title} <em className={displayItalic.className}>{titleEm}</em>
        </h1>
        <p className={cn(k.lead, "max-w-[62ch]")}>{children}</p>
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <h2 id="more-tools-title" className={k.h2}>
          {frame.title}
        </h2>
        <a
          href={frame.back.href}
          className={cn(
            LINK_CLASSES,
            "text-[14.5px] max-sm:inline-flex max-sm:min-h-11 max-sm:items-center",
          )}
        >
          {frame.all}
        </a>
      </div>
      <ul
        role="list"
        className="mt-4 grid grid-cols-3 gap-3.5 max-[1001px]:grid-cols-1 max-[1001px]:gap-2.5"
      >
        {frame.more.map((tool) => (
          <li key={tool.href}>
            <IntentLink
              href={tool.href}
              className="grid h-full grid-cols-[56px_minmax(0,1fr)] items-center gap-4 rounded-2xl bg-surface px-[18px] py-4 shadow-(--ring) transition-shadow hover:shadow-[0_0_0_1px_var(--ink)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
              <img
                src={tool.art}
                width={ART_WIDTH}
                height={ART_HEIGHT}
                alt=""
                loading="lazy"
                className="h-auto w-14"
              />
              <span className="grid gap-0.5">
                <b className="text-[15.5px]/[1.4] font-semibold tracking-[-0.005em] text-ink">
                  {tool.name}
                </b>
                <span className="text-[14px]/[1.45] text-pretty text-muted">{tool.text}</span>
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
    <div className="container-page pb-(--py)">
      <div
        className={cn(
          k.panel,
          "px-8 pt-7 pb-7.5 max-sm:px-4 max-sm:pt-[18px] max-sm:pb-5 [&_p]:max-w-[78ch] min-[1000px]:[&>div:has(>section[aria-live])]:items-start min-[1000px]:[&>div:has(>section[aria-live])>:not(section)]:mb-5 min-[1000px]:[&>div>section[aria-live]]:self-stretch",
        )}
      >
        {children}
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
        <h2 id={titleId} className={cn(k.h2, k.ctaTitle)}>
          {title}
        </h2>
        <IntentLink
          href={href}
          className={siteButton({
            variant,
            size: "lg",
            className: cn(k.ctaAction, desktopOnly && "max-sm:hidden"),
          })}
        >
          {action}
          <Icon name="arrow" />
        </IntentLink>
        {note ? <p className={cn(k.ctaNote, "text-muted")}>{note}</p> : null}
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
