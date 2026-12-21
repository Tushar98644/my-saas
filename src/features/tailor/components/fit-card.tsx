"use client";

import { Check } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { countText } from "@/features/studio/components/count";
import { useFormat, useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { CARD_TITLE, PADDED_CARD } from "./panel";

export type FitState = "on" | "listed" | "off";
export type FitItem = {
  id: string;
  name: string;
  // The post's own words, on hover.
  title?: string;
  state: FitState;
  // Not a must-have, so it stays out of the ring.
  extra?: boolean;
};
// What the ring counts: the post's must-haves, its nice-to-haves when it names no must-have, or every skill it names.
export type FitKind = "must" | "nice" | "skills";

// Blue is proven by a line of work, violet only named in a list, pale missing.
const RING: Record<FitState, string> = {
  on: "stroke-(--paint-blue)",
  listed: "stroke-[#b3a9f2]", // slop-ok: the board's violet, lighter so colour-blind readers tell it from the blue
  off: "stroke-[#f7d8d1]",
};
const DOT: Record<FitState, string> = {
  on: "bg-(--paint-blue)",
  listed: "bg-[#b3a9f2]", // slop-ok: same
  off: "bg-[#f7d8d1] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--paint-coral)_45%,#fff)]",
};
const CHIP: Record<FitState | "rest", string> = {
  on: "bg-(--paint-blue-soft) text-(--paint-blue-ink)",
  listed: "bg-(--paint-iris-soft) text-(--paint-iris-ink)",
  off: "bg-(--paint-coral-soft) text-(--paint-coral-ink)",
  rest: "bg-(--page) text-(--ink-2)",
};
const chipClasses = (look: FitState | "rest") =>
  cn(
    "inline-flex h-7 max-w-full items-center gap-1.25 rounded-full px-2.75 text-[13px] font-medium transition-shadow ease-[ease] hover:shadow-[inset_0_0_0_1.5px_currentcolor] aria-expanded:shadow-[inset_0_0_0_1.5px_currentcolor] max-sm:h-8.5",
    CHIP[look],
  );
const GROUP = "grid gap-1";
const GROUP_NAME =
  "flex flex-wrap items-center gap-x-1.75 text-[13.5px] leading-[22px] font-medium text-(--ink)";
const GROUP_CHIPS = "flex flex-wrap gap-1.5";

const STATES: readonly FitState[] = ["on", "listed", "off"];
// Chips a group shows before the rest wait behind one press.
const SHOWN = 6;
const PER_TURN = 100;
// The bare ring between two parts, in hundredths of a turn.
const GAP = 1.1;

export type FitCardProps = {
  kind: FitKind;
  items: readonly FitItem[];
  openId: string | null;
  // Pressing it does something other than open its detail below.
  asks?: (id: string) => boolean;
  onPick: (id: string) => void;
  children?: ReactNode;
};

// How well the resume fits, in one look. The number is what a line of work proves; a skill that only stands in a
// list keeps its own colour, so a full-looking ring never hides that nothing backs it up.
export function FitCard({ kind, items, openId, asks, onPick, children }: FitCardProps) {
  const { fit: t } = useMessages("studioTailor");
  const format = useFormat();
  const titleId = useId();
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => new Set());
  const counted = items.filter(({ extra }) => !extra);
  const extras = items.filter(({ extra }) => extra);
  const counts = STATES.map((state) => counted.filter((item) => item.state === state).length);
  const total = counted.length;
  const proven = counts[0] ?? 0;

  const chip = (item: FitItem) => (
    <button
      key={item.id}
      type="button"
      className={chipClasses(item.state)}
      title={item.title}
      aria-expanded={asks?.(item.id) ? undefined : openId === item.id}
      onClick={() => onPick(item.id)}
    >
      {item.state === "on" ? <Check aria-hidden className="size-3.25 stroke-3" /> : null}
      <span className="max-w-[34ch] truncate">{item.name}</span>
    </button>
  );

  const chips = (key: string, group: readonly FitItem[]) => {
    // One hidden chip takes as much room as the button that would hide it.
    const all = unfolded.has(key) || group.length <= SHOWN + 1;
    const rest = group.length - SHOWN;
    return (
      <>
        {(all ? group : group.slice(0, SHOWN)).map(chip)}
        {all ? null : (
          <button
            type="button"
            className={chipClasses("rest")}
            aria-label={countText(format, t.more, rest)}
            onClick={() => setUnfolded(new Set(unfolded).add(key))}
          >
            +{format.number(rest)}
          </button>
        )}
      </>
    );
  };

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        PADDED_CARD,
        "grid grid-cols-[124px_minmax(0,1fr)] grid-rows-[auto_auto_1fr] items-start gap-x-6 max-sm:grid-cols-[92px_minmax(0,1fr)] max-sm:grid-rows-none max-sm:items-center max-sm:gap-x-4",
      )}
    >
      <Ring counts={counts} total={total} labels={STATES.map((state) => t[state])}>
        <span>
          <b className="text-[32px] font-semibold tracking-[-0.02em] text-(--ink) max-sm:text-[25px]">
            {format.number(proven)}
          </b>
          /{format.number(total)}
        </span>
        <small className="text-[12px] leading-[16px] text-(--ink-2) max-sm:text-[10.5px] max-sm:leading-[13px]">
          {t.on}
        </small>
      </Ring>
      <div>
        <h2 id={titleId} className={CARD_TITLE}>
          {t.title}
        </h2>
        <p aria-live="polite" className="mt-px text-[14px] leading-[20px] text-(--ink-2)">
          {format.plural(t[kind], total, { proven: format.number(proven) })}
        </p>
      </div>
      <dl className="mt-3.5 grid gap-3.25 max-sm:col-span-2">
        {STATES.map((state, i) =>
          counts[i] ? (
            <div key={state} className={GROUP}>
              <dt className={GROUP_NAME}>
                <i aria-hidden className={cn("size-2.25 flex-none rounded-full", DOT[state])} />
                {t[state]}
                <b className="font-semibold">{format.number(counts[i])}</b>
                <span className="text-[13px] font-normal text-(--ink-3)">{t.notes[state]}</span>
              </dt>
              <dd className={GROUP_CHIPS}>
                {chips(
                  state,
                  counted.filter((item) => item.state === state),
                )}
              </dd>
            </div>
          ) : null,
        )}
        {extras.length > 0 ? (
          <div className={cn(GROUP, "mt-0.5 border-t border-(--line) pt-3")}>
            <dt className={GROUP_NAME}>{t.extra}</dt>
            <dd className={GROUP_CHIPS}>{chips("extra", extras)}</dd>
          </div>
        ) : null}
      </dl>
      {children}
    </section>
  );
}

// Under the skills, what stands behind the one that's open.
export function FitDetail({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3.5 flex flex-col gap-0.5 rounded-xl bg-(--page) px-3.5 py-3 text-[14px] leading-[21px] text-(--ink) max-sm:col-span-2 [&>p]:text-[13px] [&>p]:leading-[19px] [&>p]:text-(--ink-2)">
      {children}
    </div>
  );
}

function Ring({
  counts,
  total,
  labels,
  children,
}: {
  counts: readonly number[];
  total: number;
  labels: readonly string[];
  children: ReactNode;
}) {
  const parts = counts.filter(Boolean).length;
  const gap = parts > 1 ? GAP : 0;
  return (
    <div
      aria-hidden
      className="relative row-span-3 aspect-square w-31 max-sm:row-span-1 max-sm:w-23"
    >
      <svg viewBox="0 0 120 120" className="-rotate-90 fill-none stroke-13">
        {STATES.map((state, i) => {
          const count = counts[i] ?? 0;
          const before = counts.slice(0, i).reduce((sum, value) => sum + value, 0);
          const length = total ? (count / total) * PER_TURN : 0;
          return (
            <circle
              key={state}
              className={cn(
                "transition-[stroke-dasharray,stroke-dashoffset] duration-400 ease-[ease]",
                RING[state],
              )}
              cx="60"
              cy="60"
              r="52"
              pathLength={PER_TURN}
              strokeDasharray={`${Math.max(0, length - gap)} ${PER_TURN}`}
              strokeDashoffset={-((total ? (before / total) * PER_TURN : 0) + gap / 2)}
            >
              <title>{`${labels[i]}: ${count}`}</title>
            </circle>
          );
        })}
      </svg>
      <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-[15px] leading-[1.1] text-(--ink-3) tabular-nums max-sm:text-[13px]">
        {children}
      </p>
    </div>
  );
}
