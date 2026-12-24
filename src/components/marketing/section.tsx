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
import { FaqList, type FaqItem } from "./faq-list";

export const LINK_CLASSES =
  "rounded-sm font-medium text-ink underline decoration-(--line-2) underline-offset-4 transition-colors hover:decoration-ink";
export const SECTION_TITLE_CLASSES = k.h2;

const FRAME = "relative mx-auto w-(--fw)";
const FRAME_BODY = "relative flex flex-col px-(--px) py-(--py)";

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

function ToolArt({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img
      className="h-auto w-35 flex-none self-end max-lg:w-28 max-sm:hidden"
      style={{ translate: artEdge(src) }}
      src={src}
      width={ART_WIDTH}
      height={ART_HEIGHT}
      alt=""
    />
  );
}

export const HERO_PAD = "pt-7.5 pb-8.5 max-sm:pt-[18px] max-sm:pb-5";
export const TOOL_BODY = "flex flex-col gap-5 pb-16 max-sm:gap-4 max-sm:pb-12";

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
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <header className="container-page flex justify-between gap-12 pt-2 pb-6 max-sm:pt-0.5 max-sm:pb-5">
      <div className="min-w-0">
        <ToolBack back={frame.back} />
        <h1 className="mt-1.5 max-w-220 text-[44px]/[1.1] text-balance max-sm:mt-0.5 max-sm:text-[32px]">
          {title}
          {titleEm ? <em className={displayItalic.className}> {titleEm}</em> : null}
        </h1>
        <p className={cn(k.lead, "mt-2.5 max-w-200 text-[17px]/[1.5]")}>{children}</p>
        <p className="mt-1.5 max-w-200 text-[14px]/[1.5] text-pretty text-muted">
          <span className="mr-2 font-medium text-ink">{eyebrow}</span>
          {privacy}
        </p>
        {actions}
      </div>
      <ToolArt src={frame.art} />
    </header>
  );
}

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
    <section aria-labelledby={id} className="py-5 max-sm:py-3">
      <h2 id={id} className={k.h2}>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function ToolCard({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      data-card=""
      className={cn(k.panel, "min-w-0 overflow-clip", className)}
    >
      <div className={k.band}>
        <h2 id={id} className={k.bandTitle}>
          {title}
        </h2>
      </div>
      <div className="px-7 py-5 max-sm:px-4.5 max-sm:py-4">{children}</div>
    </section>
  );
}

export function ToolQuestions({
  id,
  title,
  items,
  children,
}: {
  id: string;
  title: ReactNode;
  items: readonly FaqItem[];
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-5 max-sm:gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section
        aria-labelledby={id}
        className={cn(k.panel, "px-7 pt-6 pb-2 max-sm:px-4.5 max-sm:pt-5 only:lg:col-span-2")}
      >
        <h2 id={id} className={k.h2}>
          {title}
        </h2>
        <FaqList items={items} className="mt-3 border-t-0 *:last:border-b-0" />
      </section>
      {children}
    </div>
  );
}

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
  variant?: "primary" | "ghost";
  desktopOnly?: boolean;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "@container min-w-0 rounded-[20px] bg-(--soft) px-7 py-6 max-sm:px-4.5 max-sm:py-5",
        desktopOnly && "max-sm:hidden",
      )}
    >
      <div className="flex h-full flex-col items-start gap-4 @min-[560px]:flex-row @min-[560px]:items-center @min-[560px]:gap-6">
        <Otto
          pose="read"
          size={144}
          title={art}
          className="size-24 flex-none @max-[559px]:lg:order-last @max-[559px]:lg:mt-auto @max-[559px]:lg:-mr-2 @max-[559px]:lg:-mb-6 @max-[559px]:lg:size-42 @max-[559px]:lg:self-end"
        />
        <div className="min-w-0 @min-[560px]:flex-1">
          <h2
            id={titleId}
            className="font-display text-[26px]/[1.2] tracking-[-0.015em] text-balance text-ink"
          >
            {title}
          </h2>
          <p className="mt-1.5 text-[15px]/[1.5] text-pretty text-ink">{note}</p>
        </div>
        <IntentLink
          href={href}
          className={siteButton({
            variant,
            className:
              "h-11 max-w-full max-sm:h-auto max-sm:w-full max-sm:py-2.5 max-sm:leading-tight max-sm:whitespace-normal",
          })}
        >
          {action}
          <Icon name="arrow" />
        </IntentLink>
      </div>
    </section>
  );
}

export function MoreTools({ frame, className }: { frame: ToolFrame; className?: string }) {
  return (
    <section
      aria-labelledby="more-tools-title"
      className={cn(k.panel, "@container overflow-clip", className)}
    >
      <div className={k.band}>
        <h2 id="more-tools-title" className={k.bandTitle}>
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
        className="grid divide-border @max-[899px]:divide-y @min-[900px]:grid-cols-3 @min-[900px]:divide-x"
      >
        {frame.more.map((tool) => (
          <li key={tool.href}>
            <IntentLink
              href={tool.href}
              className="group grid h-full grid-cols-[72px_minmax(0,1fr)] items-center gap-5 px-7 py-5 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent max-sm:grid-cols-[56px_minmax(0,1fr)] max-sm:gap-3.5 max-sm:px-4.5 max-sm:py-4"
            >
              <LateImage
                src={tool.art}
                width={ART_WIDTH}
                height={ART_HEIGHT}
                alt=""
                className="h-auto w-full"
              />
              <span className="grid gap-0.5">
                <b className="text-[16px]/[1.4] font-semibold tracking-[-0.005em] text-ink decoration-1 underline-offset-3 group-hover:underline">
                  {tool.name}
                </b>
                <span className="text-[14.5px]/[1.45] text-pretty text-muted">{tool.text}</span>
              </span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </section>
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
  variant?: "primary" | "ghost";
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
