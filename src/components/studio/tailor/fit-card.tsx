"use client";

import { Check } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { countText } from "@/components/studio/count";
import { useFormat, useMessages } from "@/i18n/client";
import s from "./tailor.module.css";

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
      data-kind={item.state}
      title={item.title}
      aria-expanded={asks?.(item.id) ? undefined : openId === item.id}
      onClick={() => onPick(item.id)}
    >
      {item.state === "on" ? <Check aria-hidden /> : null}
      <span>{item.name}</span>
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
            data-kind="rest"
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
    <section aria-labelledby={titleId} className={`${s.card} ${s.fit}`}>
      <Ring counts={counts} total={total} labels={STATES.map((state) => t[state])}>
        <span>
          <b>{format.number(proven)}</b>/{format.number(total)}
        </span>
        <small>{t.on}</small>
      </Ring>
      <div className={s.fitHead}>
        <h2 id={titleId}>{t.title}</h2>
        <p aria-live="polite">{format.plural(t[kind], total, { proven: format.number(proven) })}</p>
      </div>
      <dl className={s.groups}>
        {STATES.map((state, i) =>
          counts[i] ? (
            <div key={state} data-kind={state}>
              <dt>
                <i aria-hidden />
                {t[state]}
                <b>{format.number(counts[i])}</b>
                <span>{t.notes[state]}</span>
              </dt>
              <dd>
                {chips(
                  state,
                  counted.filter((item) => item.state === state),
                )}
              </dd>
            </div>
          ) : null,
        )}
        {extras.length > 0 ? (
          <div data-extra="">
            <dt>{t.extra}</dt>
            <dd>{chips("extra", extras)}</dd>
          </div>
        ) : null}
      </dl>
      {children}
    </section>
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
    <div aria-hidden className={s.ring}>
      <svg viewBox="0 0 120 120">
        {counts.map((count, i) => {
          const before = counts.slice(0, i).reduce((sum, value) => sum + value, 0);
          const length = total ? (count / total) * PER_TURN : 0;
          return (
            <circle
              key={STATES[i]}
              data-kind={STATES[i]}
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
      <p>{children}</p>
    </div>
  );
}
