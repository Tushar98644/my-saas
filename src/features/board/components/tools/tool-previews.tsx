import { Check, TriangleAlert } from "lucide-react";
import { ANSWER_LIST, AnswerRow, ExampleTag } from "@/features/tools/components/shared/workbench";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";

// What each of the first three tools gives back, drawn small as its own page draws it. Every check, number and flag is
// what the tool itself says: the match score is its own example's, the flags are the ones it finds in this message.
type Words = Messages["boardTools"]["preview"];

const SCORE = 68;

function CheckerPreview({ resume }: Words) {
  return (
    <ul className="grid gap-3">
      {[resume.readable, resume.email, resume.column].map((check) => (
        <li key={check} className="flex items-center gap-2.5">
          <Check className="size-4 flex-none text-accent" />
          {check}
        </li>
      ))}
      <li className="flex items-center gap-2.5 font-semibold text-fail-ink">
        <TriangleAlert className="size-4 flex-none" />
        {resume.short}
      </li>
    </ul>
  );
}

function MatchPreview({ match }: Words) {
  const { number } = useFormat();
  return (
    <div>
      <p className="text-muted">
        {rich(
          match.score,
          {
            b: (score) => (
              <b className="font-title text-[36px]/none font-normal text-muted">{score}</b>
            ),
          },
          { score: number(SCORE) },
        )}
      </p>
      <div className="mt-2.5 mb-3.5 h-1.5 rounded-full bg-(--line)">
        <div
          className="h-full rounded-full bg-accent opacity-45 grayscale"
          style={{ width: `${SCORE}%` }}
        />
      </div>
      <ul className={ANSWER_LIST}>
        <AnswerRow label={match.must}>
          {fmt(match.found, { count: number(4), total: number(5) })}
        </AnswerRow>
        <AnswerRow label={match.add}>+12</AnswerRow>
      </ul>
    </div>
  );
}

function ScamPreview({ scam }: Words) {
  return (
    <div>
      <p className="text-[14px]/[1.75]">
        {rich(scam.text, {
          b: (sign) => (
            <mark className="rounded-sm bg-fail-soft [box-decoration-break:clone] px-1 py-0.5 text-fail-ink [-webkit-box-decoration-break:clone]">
              {sign}
            </mark>
          ),
        })}
      </p>
      <p className="mt-3 font-semibold text-fail-ink">{scam.flags}</p>
    </div>
  );
}

const PREVIEWS: Record<string, typeof CheckerPreview> = {
  resumeChecker: CheckerPreview,
  jobMatch: MatchPreview,
  scamCheck: ScamPreview,
};

export function ToolPreview({ id, t: words }: { id: string; t: Words }) {
  const Preview = PREVIEWS[id];
  return (
    <div
      className="grid content-start bg-(--surface-2) px-6 py-5 text-[14px]/5 text-ink max-lg:border-l max-lg:border-border max-sm:hidden lg:border-t lg:border-border"
      aria-hidden
    >
      <ExampleTag className="mb-3 justify-self-start">{words.example}</ExampleTag>
      {Preview ? <Preview {...words} /> : null}
    </div>
  );
}
