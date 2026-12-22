import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/* The job board's shared looks. Each one is written here once; pages pass only what differs. */

const LOOK = {
  ink: "bg-neutral-950 text-white hover:bg-neutral-800",
  light: "bg-white text-neutral-950 shadow-button hover:shadow-button-hover",
  pen: "bg-pen-600 text-white hover:bg-neutral-950 disabled:cursor-default disabled:opacity-60",
};
const SIZE = {
  xs: "h-8 px-3.5 text-[13.5px]",
  sm: "h-9.5 px-3.5 text-[14px]",
  md: "h-9.5 px-4.5 text-[14px]",
  lg: "h-11.5 px-5.5 text-[15px]",
};

// The board's one button, for a <button>, an <a> or a <Link>.
export const btn = (look: keyof typeof LOOK, size: keyof typeof SIZE = "md", extra?: string) =>
  cn(
    "relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium tracking-[-0.005em] whitespace-nowrap transition-[background-color,box-shadow,scale] duration-150 active:scale-[0.99]",
    LOOK[look],
    SIZE[size],
    extra,
  );

export const ICON_BUTTON =
  "grid size-10 flex-none cursor-pointer place-items-center rounded-lg text-neutral-950 hover:bg-[#eef0f7] max-sm:h-11 max-sm:min-w-11";
export const CHIP =
  "inline-flex h-7.5 cursor-pointer items-center gap-2 rounded-full bg-white pr-2.5 pl-3 text-[13px] whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_#c9c9c9] [&_svg]:size-2.5 [&_svg]:text-soft";
export const BADGE =
  "grid h-4.5 min-w-4.5 place-items-center rounded-[9px] bg-pen-600 px-1.25 text-[11px] font-semibold text-white";

export const H1 =
  "font-title text-[42px] leading-[1.1] font-normal tracking-[-0.02em] text-balance text-neutral-950 max-sm:text-[34px]";
export const H2 =
  "font-title text-[30px] leading-[1.15] font-normal tracking-[-0.015em] text-neutral-950";
export const LEDE =
  "mt-2 max-w-[56ch] text-[16px] leading-[1.55] text-pretty text-neutral-600 max-sm:text-[15.5px] [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums";

export const CARD = "rounded-2xl bg-white p-5.5 shadow-line";
// A list of jobs: a card that runs edge to edge on a phone.
export const LIST_CARD =
  "overflow-hidden rounded-2xl bg-white shadow-line max-sm:mx-[calc(-1*var(--edge,16px))] max-sm:rounded-none max-sm:border-y max-sm:border-neutral-200 max-sm:shadow-none [&_[tabindex]:focus]:outline-none";

// A page's column. On a phone every control in it is at least 44px tall.
export const PAGE =
  'mx-auto max-w-340 px-10 max-sm:px-4 max-sm:[&_button:not(h3_>_button)]:min-h-11 max-sm:[&_input:not([type="radio"],[type="checkbox"])]:min-h-11 max-sm:[&_nav_a]:inline-flex max-sm:[&_nav_a]:min-h-11 max-sm:[&_nav_a]:items-center max-sm:[&_section>a]:inline-flex max-sm:[&_section>a]:min-h-11 max-sm:[&_section>a]:items-center max-sm:[&_select]:min-h-11';

export function CardHead({
  title,
  note,
  small,
}: {
  title: ReactNode;
  note?: ReactNode;
  small?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h5 className={cn("font-semibold", small ? "text-[14.5px]" : "text-[15.5px]")}>{title}</h5>
      {note ? (
        <small className={cn("text-soft", small ? "text-[12px]" : "text-[12.5px]")}>{note}</small>
      ) : null}
    </div>
  );
}

// Pay by level: one bar a level, lighter to darker, with the middle pay at its end.
const TONES = ["#9aafe6", "#6f8bdc", "#4d6bd6", "#2f4ec4", "#243ea0"];
export function PayBars({
  rows,
  small,
  start = 0,
}: {
  rows: {
    key: string;
    label: ReactNode;
    title?: string;
    // Where the bar starts, in percent of the row: a range begins at its low end.
    from?: number;
    size: number;
    value: ReactNode;
  }[];
  small?: boolean;
  // How far along the tones the first bar is.
  start?: number;
}) {
  return (
    <div className={cn("flex flex-col gap-2.5", small ? "mt-4" : "mt-4.5")}>
      {rows.map(({ key, label, title, from = 0, size, value }, i) => (
        <div
          key={key}
          className={cn(
            "grid items-center",
            small
              ? "grid-cols-[56px_minmax(0,1fr)_auto] gap-3.5 text-[12.5px] leading-4.5"
              : "grid-cols-[58px_1fr_auto] gap-3 text-[13.5px]",
          )}
        >
          <span className="text-neutral-600" title={title}>
            {label}
          </span>
          <span className="h-5.5 overflow-hidden rounded-md bg-pen-50">
            <i
              className="block h-full rounded-md"
              style={{
                marginLeft: `${from}%`,
                width: `${size}%`,
                background: TONES[Math.min(i + start, TONES.length - 1)],
              }}
            />
          </span>
          <b className="min-w-12 text-right font-semibold tabular-nums">{value}</b>
        </div>
      ))}
    </div>
  );
}

// The top of a list page: its title, one line, the search under them, and a drawing beside.
export function PageHead({
  title,
  lede,
  aside,
  children,
}: {
  title: ReactNode;
  lede: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 pt-7.5 pb-8.5 max-[861px]:grid-cols-1 max-sm:pt-4.5 max-sm:pb-5">
      <div>
        <h1 className={H1}>{title}</h1>
        <p className={LEDE}>{lede}</p>
        {children}
      </div>
      {aside}
    </header>
  );
}

export function BackLink({
  label,
  href,
  children,
}: {
  label: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <nav className="flex h-7.5 items-start text-[14px] max-sm:h-11" aria-label={label}>
      <a
        className="inline-flex items-center gap-1.5 text-neutral-600 before:ml-0.5 before:size-1.75 before:rotate-45 before:border-b-[1.6px] before:border-l-[1.6px] before:border-current hover:text-neutral-950"
        href={href}
      >
        {children}
      </a>
    </nav>
  );
}

// Up to a few numbers in a row; four or more stand in two columns on a phone.
export function Facts({ items }: { items: (readonly [string, ReactNode])[] }) {
  return (
    <dl
      className={cn(
        "mt-5.5 flex flex-wrap gap-x-10 gap-y-3 max-sm:mt-4.5 max-sm:gap-x-6",
        items.length > 3 &&
          "max-sm:grid max-sm:grid-cols-[repeat(2,auto)] max-sm:justify-start max-sm:gap-x-11",
      )}
    >
      {items.map(([name, value]) => (
        <div className="flex flex-col-reverse gap-0.5" key={name}>
          <dt className="text-[14px] text-neutral-600">{name}</dt>
          <dd className="text-[24px] font-semibold tracking-[-0.01em] tabular-nums max-sm:text-[20px]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({
  title,
  alert,
  children,
}: {
  title?: ReactNode;
  alert?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center gap-1.5 px-6 pt-14 pb-15 text-center text-[14.5px] text-neutral-600"
      role={alert ? "alert" : undefined}
    >
      {title ? (
        <b className="font-title text-[26px] leading-[1.1] font-normal text-neutral-950">{title}</b>
      ) : null}
      {children}
    </div>
  );
}

export function Questions({ items }: { items: { key: string; q: ReactNode; a: ReactNode }[] }) {
  return items.map(({ key, q, a }) => (
    <details
      className="group border-t border-neutral-200 first:border-t-0 last:border-b [&_p_a]:text-neutral-950 [&_p_a]:underline [&_p_a]:underline-offset-3"
      key={key}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[16px] font-medium group-first:pt-1.5 after:text-[20px] after:font-normal after:text-soft after:transition-[rotate] after:duration-200 after:content-['+'] group-open:after:rotate-45 [&::-webkit-details-marker]:hidden">
        {q}
      </summary>
      <p className="-mt-1.5 mb-5 max-w-160 text-[15px] leading-[1.6] text-neutral-600">{a}</p>
    </details>
  ));
}
