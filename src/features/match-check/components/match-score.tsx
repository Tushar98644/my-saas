import { useId } from "react";
import { Progress, type ProgressTone } from "@/components/ui/progress";
import { fmt } from "@/i18n/format";
import { formatFor, type Format } from "@/i18n/intl";
import matchCheckEn from "@/i18n/messages/en/match-check";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore, ScoreBand } from "@/features/match-check/lib/score";
import { fixText, partLabel, partNote, scoreLabel } from "@/features/match-check/lib/score-copy";
import { cn } from "@/lib/utils";

const TONE: Record<ScoreBand, ProgressTone> = { strong: "pass", close: "warn", gaps: "fail" };
const BAND_INK: Record<ScoreBand, string> = {
  strong: "text-pass-ink",
  close: "text-warn-ink",
  gaps: "text-fail-ink",
};

export type MatchScoreViewProps = {
  score: MatchScore;
  titleAs?: "h2" | "h3";
  t?: MatchCheckMessages;
  format?: Format;
};

// The number, how it was worked out part by part, and the changes that would raise it most.
export function MatchScoreView({
  score,
  titleAs = "h2",
  t = matchCheckEn,
  format = formatFor("en"),
}: MatchScoreViewProps) {
  const Title = titleAs;
  const Sub = titleAs === "h2" ? "h3" : "h4";
  const words = t.score;
  const titleId = useId();
  const parts = [...score.parts].sort((a, b) => Number(a.got === null) - Number(b.got === null));
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Title id={titleId} className="text-sm font-medium text-muted">
          {words.title}
        </Title>
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="sr-only">{scoreLabel(score, t, format)}</span>
          <span
            aria-hidden
            className="font-display text-7xl/none tracking-tight text-ink lining-nums tabular-nums"
          >
            {format.number(score.score)}
            <span className="text-2xl text-muted">{words.outOf}</span>
          </span>
          <span aria-hidden className={cn("text-lg/7 font-semibold", BAND_INK[score.band])}>
            {words.bands[score.band]}
          </span>
        </p>
        <Progress
          value={score.score}
          label={words.title}
          hideLabel
          tone={TONE[score.band]}
          size="sm"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Sub className="text-sm font-medium text-ink">{words.howTitle}</Sub>
        <table className="w-full border-y border-border text-left text-sm/6">
          <thead className="sr-only">
            <tr>
              <th scope="col">{words.part}</th>
              <th scope="col">{words.points}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {parts.map((part) => {
              const skipped = part.got === null;
              return (
                <tr key={part.key} className="align-top">
                  <th scope="row" className="py-2.5 pr-3 font-normal">
                    <span className={cn("block font-medium", skipped ? "text-muted" : "text-ink")}>
                      {partLabel(part, t)}
                    </span>
                    <span className="block text-xs/5 text-subtle">
                      {partNote(part.note, t, format)}
                    </span>
                  </th>
                  <td className="py-2.5 text-right whitespace-nowrap tabular-nums">
                    {skipped ? (
                      <span className="text-xs/5 text-subtle">{words.notScored}</span>
                    ) : (
                      <span className="text-ink">
                        {format.number(part.got ?? 0)}
                        <span className="text-muted"> / {format.number(part.max)}</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-xs/5 text-subtle tabular-nums">
          {fmt(words.how, { got: format.number(score.got), max: format.number(score.max) })}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Sub className="text-sm font-medium text-ink">{words.fixesTitle}</Sub>
        {score.fixes.length > 0 ? (
          <>
            <ol className="flex flex-col divide-y divide-border border-y border-border">
              {score.fixes.map((fix) => {
                const text = fixText(fix, t);
                return (
                  <li
                    key={`${fix.kind}:${text}`}
                    className="flex items-start justify-between gap-4 py-2.5"
                  >
                    <span className="min-w-0 text-sm/6 text-pretty text-ink">{text}</span>
                    <span className="shrink-0 text-sm/6 font-semibold text-fail-ink tabular-nums">
                      <span aria-hidden>
                        {fmt(words.gain, { points: format.number(fix.points) })}
                      </span>
                      <span className="sr-only">{format.plural(words.gainLabel, fix.points)}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="text-xs/5 text-subtle">{words.fixesNote}</p>
          </>
        ) : (
          <p className="text-sm text-muted">{words.noFixes}</p>
        )}
      </div>
    </section>
  );
}
