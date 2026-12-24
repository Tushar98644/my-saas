import { fmt } from "@/i18n/format";
import { formatFor, type Format } from "@/i18n/intl";
import type { MatchCount } from "@/features/match-check/lib/check";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { MatchScore } from "@/features/match-check/lib/score";
import { fixText, partLabel, partNote, scoreLabel } from "@/features/match-check/lib/score-copy";
import { Bars, Pill, Ring } from "@/features/tools/components/shared/drawn";
import { ANSWER_LIST, ANSWER_NOTE } from "@/features/tools/components/shared/workbench";
import { cn } from "@/lib/utils";

type Words = { t: MatchCheckMessages; format?: Format };

export function ScoreRing({
  score,
  large = false,
  t,
  format = formatFor("en"),
}: { score: MatchScore; large?: boolean } & Words) {
  return (
    <Ring share={score.score} className={large ? "size-44 max-sm:size-36" : "size-28"}>
      <span className="sr-only">{scoreLabel(score, t, format)}</span>
      <span
        aria-hidden
        className={cn(
          "font-display leading-none tracking-[-0.02em] text-ink lining-nums",
          large ? "text-[68px] max-sm:text-[56px]" : "text-[42px]",
        )}
      >
        {format.number(score.score)}
      </span>
      <span
        aria-hidden
        className={cn("text-muted", large ? "-mt-3.5 text-[15px]/5" : "-mt-2.5 text-[13px]/4")}
      >
        {t.score.outOf}
      </span>
    </Ring>
  );
}

export function SkillCount({
  label,
  count: { found, total },
  t,
  format = formatFor("en"),
}: { label: string; count: MatchCount } & Words) {
  if (total === 0) return null;
  return (
    <div className="min-w-0">
      <p className="text-[14px]/5 text-muted">{label}</p>
      <p className="text-[16px]/6 font-semibold text-ink tabular-nums">
        {fmt(t.score.notes.skills, { found: format.number(found), total: format.number(total) })}
      </p>
      <Bars on={found} of={total} className="mt-2" />
    </div>
  );
}

export function ScoreFixes({ score, t, format = formatFor("en") }: { score: MatchScore } & Words) {
  const words = t.score;
  if (score.fixes.length === 0) return <p className="text-[15px]/6 text-muted">{words.noFixes}</p>;
  return (
    <ol className={ANSWER_LIST}>
      {score.fixes.map((fix) => {
        const text = fixText(fix, t);
        return (
          <li key={`${fix.kind}:${text}`} className="flex items-start justify-between gap-4">
            <span className="min-w-0 text-pretty text-ink">{text}</span>
            <Pill>
              <span aria-hidden>{fmt(words.gain, { points: format.number(fix.points) })}</span>
              <span className="sr-only">{format.plural(words.gainLabel, fix.points)}</span>
            </Pill>
          </li>
        );
      })}
    </ol>
  );
}

export function ScoreParts({ score, t, format = formatFor("en") }: { score: MatchScore } & Words) {
  const words = t.score;
  const parts = [...score.parts].sort((a, b) => Number(a.got === null) - Number(b.got === null));
  return (
    <div className="flex flex-col gap-3">
      <table className="w-full border-y border-border text-left text-[15px]/6">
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
                    <span className="font-semibold text-ink">
                      {format.number(part.got ?? 0)}
                      <span className="font-normal text-muted"> / {format.number(part.max)}</span>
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
