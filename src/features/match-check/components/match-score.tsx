import { Progress } from "@/components/ui/progress";
import { fmt } from "@/i18n/format";
import { formatFor, type Format } from "@/i18n/intl";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore } from "@/features/match-check/lib/score";
import { fixText, partLabel, partNote, scoreLabel } from "@/features/match-check/lib/score-copy";
import { ANSWER_LIST, ANSWER_NOTE } from "@/features/tools/components/shared/workbench";
import { cn } from "@/lib/utils";

type Words = { t: MatchCheckMessages; format?: Format };

// The number out of 100 and what it means; grey for the example, so ink and blue are the visitor's own.
export function ScoreValue({
  score,
  example = false,
  t,
  format = formatFor("en"),
}: { score: MatchScore; example?: boolean } & Words) {
  const words = t.score;
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="sr-only">{scoreLabel(score, t, format)}</span>
        <span
          aria-hidden
          className={cn(
            "font-display text-[60px]/none tracking-tight lining-nums tabular-nums",
            example ? "text-muted" : "text-ink",
          )}
        >
          {format.number(score.score)}
          <span className="text-[22px] text-muted">{words.outOf}</span>
        </span>
        <span
          aria-hidden
          className={cn("text-[16px]/6 font-semibold", example ? "text-muted" : "text-ink")}
        >
          {words.bands[score.band]}
        </span>
      </p>
      <Progress
        value={score.score}
        label={words.title}
        hideLabel
        tone="pass"
        size="sm"
        className={cn(example && "opacity-45 grayscale")}
      />
    </div>
  );
}

// The changes that would raise the score most, each with the points it adds.
export function ScoreFixes({ score, t, format = formatFor("en") }: { score: MatchScore } & Words) {
  const words = t.score;
  if (score.fixes.length === 0) return <p className="text-sm text-muted">{words.noFixes}</p>;
  return (
    <ol className={ANSWER_LIST}>
      {score.fixes.map((fix) => {
        const text = fixText(fix, t);
        return (
          <li key={`${fix.kind}:${text}`} className="flex items-start justify-between gap-4">
            <span className="min-w-0 text-pretty text-ink">{text}</span>
            <span className="shrink-0 font-semibold text-ink tabular-nums">
              <span aria-hidden>{fmt(words.gain, { points: format.number(fix.points) })}</span>
              <span className="sr-only">{format.plural(words.gainLabel, fix.points)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// How the number was worked out, part by part; the parts that didn't count come last.
export function ScoreParts({ score, t, format = formatFor("en") }: { score: MatchScore } & Words) {
  const words = t.score;
  const parts = [...score.parts].sort((a, b) => Number(a.got === null) - Number(b.got === null));
  return (
    <div className="flex flex-col gap-2">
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
                  <span className="block text-[14px]/5 text-muted">
                    {partNote(part.note, t, format)}
                  </span>
                </th>
                <td className="py-2.5 text-right whitespace-nowrap tabular-nums">
                  {skipped ? (
                    <span className="text-[14px]/5 text-muted">{words.notScored}</span>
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
      <p className={ANSWER_NOTE}>
        {fmt(words.how, { got: format.number(score.got), max: format.number(score.max) })}
      </p>
    </div>
  );
}
