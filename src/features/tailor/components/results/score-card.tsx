"use client";

import { useId } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore, ScoreBand, ScoreFix } from "@/features/match-check/lib/score";
import { fixText, partLabel, partNote, scoreLabel } from "@/features/match-check/lib/score-copy";
import { cn } from "@/lib/utils";
import { CARD_TITLE, PADDED_CARD } from "../panel";

const BAND: Record<ScoreBand, string> = {
  strong: "bg-(--paint-blue-soft) text-(--paint-blue-ink)",
  close: "bg-(--paint-iris-soft) text-(--paint-iris-ink)",
  gaps: "bg-(--paint-coral-soft) text-(--paint-coral-ink)",
};

// What a change is about, short enough for a chip; its whole sentence is the chip's title.
function fixName(fix: ScoreFix, t: MatchCheckMessages): string {
  switch (fix.kind) {
    case "add":
    case "show":
      return fix.skill;
    case "title":
      return fix.title;
    case "place":
      return fix.place;
    case "degree":
      return t.score.parts.experience;
    default:
      return t.score.parts.file;
  }
}

// The score out of 100 as a gauge, a bar for each part that counted, and what would raise it most.
export function ScoreCard({ score }: { score: MatchScore }) {
  const t = useMessages("matchCheck");
  const format = useFormat();
  const titleId = useId();
  const words = t.score;
  const parts = score.parts.flatMap(({ got, ...part }) => (got === null ? [] : [{ ...part, got }]));
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        PADDED_CARD,
        "grid grid-cols-[124px_minmax(0,1fr)] items-center gap-x-6 max-sm:grid-cols-1 max-sm:gap-y-3.5",
      )}
    >
      <div className="flex flex-col items-center text-center">
        <svg aria-hidden viewBox="0 0 120 68" className="w-31 fill-none stroke-[#e7e8ee] stroke-13">
          <path d="M10 61A50 50 0 0 1 110 61" />
          <path
            className="stroke-(--paint-blue)"
            d="M10 61A50 50 0 0 1 110 61"
            pathLength={100}
            strokeDasharray={`${score.score} 200`}
          />
        </svg>
        <p aria-hidden className="-mt-8 text-[13px] leading-[32px] text-(--ink-3) tabular-nums">
          <b className="text-[29px] font-semibold tracking-[-0.02em] text-(--ink)">
            {format.number(score.score)}
          </b>
          {words.outOf}
        </p>
        <span
          aria-hidden
          className={cn(
            "mt-1.5 rounded-xl px-2.5 py-0.75 text-[12.5px] leading-[18px] font-medium",
            BAND[score.band],
          )}
        >
          {words.bands[score.band]}
        </span>
      </div>
      <div>
        <h2 id={titleId} className={CARD_TITLE}>
          {words.title}
        </h2>
        <p className="sr-only">{scoreLabel(score, t, format)}</p>
        <dl className="mt-2.5 grid gap-1.75">
          {parts.map((part) => {
            const note = partNote(part.note, t, format);
            return (
              <div
                key={part.key}
                title={note}
                className="grid grid-cols-[196px_minmax(0,1fr)] items-center gap-x-3.5 text-[13.5px] leading-[20px] max-sm:grid-cols-1"
              >
                <dt className="text-(--ink-2)">{partLabel(part, t)}</dt>
                <dd className="flex items-center gap-3">
                  <i aria-hidden className="h-2 flex-1 overflow-hidden rounded-sm bg-[#e7e8ee]">
                    <i
                      className="block h-full rounded-sm bg-(--paint-blue)"
                      style={{ width: `${(part.got / part.max) * 100}%` }}
                    />
                  </i>
                  <span className="min-w-10 text-right text-[13px] text-(--ink-3) tabular-nums">
                    <b className="font-semibold text-(--ink)">{format.number(part.got)}</b>/
                    {format.number(part.max)}
                  </span>
                  <span className="sr-only">{note}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      {score.fixes.length > 0 ? (
        <div className="col-span-full mt-4 border-t border-(--line) pt-3.5">
          <h3 className="text-[13.5px] leading-[20px] font-semibold text-(--ink)">
            {words.fixesTitle}
          </h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {score.fixes.map((fix) => {
              const text = fixText(fix, t);
              return (
                <li
                  key={`${fix.kind}:${text}`}
                  title={text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-(--line) px-3 text-[13px] leading-[28px] text-(--ink)"
                >
                  <b aria-hidden className="font-semibold text-(--paint-blue-ink) tabular-nums">
                    {words.gain.replace("{points}", format.number(fix.points))}
                  </b>
                  <span aria-hidden>{fixName(fix, t)}</span>
                  <span className="sr-only">
                    {text}: {format.plural(words.gainLabel, fix.points)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[12.5px] leading-[18px] text-(--ink-3)">{words.fixesNote}</p>
        </div>
      ) : null}
    </section>
  );
}
