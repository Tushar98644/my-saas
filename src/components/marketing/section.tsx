import type { ReactNode } from "react";
import { Otto, type OttoPose } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import { IntentLink } from "@/components/site/intent-link";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { ART_HEIGHT, ART_WIDTH, artEdge, type ToolFrame } from "@/components/site/tool-art";
import { LateImage } from "@/components/ui/late-image";
import { cn } from "@/lib/utils";
import { displayItalic } from "./display-italic";
import { type FaqItem, FaqList } from "./faq-list";

export const LINK_CLASSES =
  "rounded-sm font-medium text-ink underline decoration-(--line-2) underline-offset-4 transition-colors hover:decoration-ink";
// Every section's title, in the board's title face.
export const SECTION_TITLE_CLASSES = k.h2;
// A title beside its content, as on the board: a narrow column for the title, the rest for what it names.
const SIDE_CLASSES = "grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start";

const FRAME = "relative mx-auto w-(--fw)";
const FRAME_BODY = "relative flex flex-col px-(--px) py-(--py)";

// A page's sections in one column, parted by hairlines.
export function Frames({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-x-clip", className)}>{children}</div>;
}

export function FrameGap() {
  return (
    <div aria-hidden="true" className="container-page">
      <div className="border-t border-border" />
    </div>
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

// The way back to Tools, on its own line above a tool's title.
function ToolBack({ back }: { back: ToolFrame["back"] }) {
  return (
    <a
      href={back.href}
      data-tool-back=""
      className="-ml-[3px] inline-flex h-7 items-center gap-1 rounded-md text-[14.5px] font-medium text-muted hover:text-ink max-sm:h-11"
    >
      <Icon name="chev" className="rotate-180" />
      {back.label}
    </a>
  );
}

// A tool's own pen picture at the end of its title's row, its ink on the page's edge; phones leave it out.
export function ToolArt({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img
      className="h-auto w-24 flex-none self-end max-sm:hidden"
      style={{ translate: artEdge(src) }}
      src={src}
      width={ART_WIDTH}
      height={ART_HEIGHT}
      alt=""
    />
  );
}

export const HERO_PAD = "pt-7.5 pb-8.5 max-sm:pt-[18px] max-sm:pb-5";

// A tool's title block: the way back, the title, one line on what you get, and one quiet line of facts (what it costs,
// where your text goes). Short, so the tool under it is on the first screen.
export function ToolHero({
  frame,
  eyebrow,
  privacy,
  title,
  titleEm,
  actions,
  children,
}: {
  frame: ToolFrame;
  eyebrow: string;
  privacy?: string;
  title: ReactNode;
  titleEm?: string;
  // The buttons of a page that has no tool of its own under its title.
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <header className="container-page flex justify-between gap-10 pt-3 pb-6 max-sm:pt-0.5 max-sm:pb-5">
      <div className="min-w-0">
        <ToolBack back={frame.back} />
        <h1 className="mt-2.5 max-sm:mt-0.5">
          {title}
          {titleEm ? <em className={displayItalic.className}> {titleEm}</em> : null}
        </h1>
        <p className={cn(k.lead, "mt-2.5 max-w-[800px]")}>{children}</p>
        <p className="mt-2 text-[14px]/[1.5] text-pretty text-muted">
          <span className="mr-3 font-medium text-ink">{eyebrow}</span>
          {privacy}
        </p>
        {actions}
      </div>
      <ToolArt src={frame.art} />
    </header>
  );
}

// A titled part of a tool's page under the tool, on the page's own edges.
export function ToolSection({
  id,
  title,
  children,
}: {
  id: string;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={k.h2}>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

// Otto's one line and one button at the end of a tool's page. For an action a phone can't take (installing Otto for
// Chrome) phones leave the whole line out.
export function ToolClosing({
  titleId,
  title,
  art,
  note,
  href,
  action,
  variant = "ghost",
  desktopOnly = false,
}: {
  titleId: string;
  title: string;
  art: string;
  note: string;
  href: string;
  action: string;
  // primary on a page whose own main action this repeats.
  variant?: "primary" | "ghost";
  desktopOnly?: boolean;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        k.panel,
        "flex flex-wrap items-center gap-x-5 gap-y-4 px-6 py-4 max-sm:p-4",
        desktopOnly && "max-sm:hidden",
      )}
    >
      <Otto pose="read" size={144} title={art} className="-ml-2 size-14 flex-none" />
      <div className="min-w-0 flex-1 sm:basis-80">
        <h2 id={titleId} className="font-display text-[22px]/[1.25] text-balance text-ink">
          {title}
        </h2>
        <p className="mt-0.5 text-[14px]/[1.45] text-pretty text-muted">{note}</p>
      </div>
      <IntentLink
        href={href}
        className={siteButton({
          variant,
          className:
            "max-sm:h-auto max-sm:w-full max-sm:py-2.5 max-sm:leading-tight max-sm:whitespace-normal",
        })}
      >
        {action}
        <Icon name="arrow" />
      </IntentLink>
    </section>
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
              className="grid h-full grid-cols-[56px_minmax(0,1fr)] items-start gap-4 rounded-2xl bg-surface px-[18px] py-4 shadow-(--ring) transition-shadow hover:shadow-[0_0_0_1px_var(--ink)]"
            >
              <LateImage
                src={tool.art}
                width={ART_WIDTH}
                height={ART_HEIGHT}
                alt=""
                className="h-auto w-14 self-center"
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
}: ClosingCtaProps) {
  return (
    <section aria-labelledby={titleId} className="container-page py-(--py)">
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
}
