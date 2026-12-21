import { Check, Flag, TriangleAlert } from "lucide-react";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";

// What each of the large cards gives back, drawn small as one white result on the card's paint. Every check, number and
// flag is what the tool itself says: the match score is its own example's, the flags are the ones it finds in this
// message (tools-page.test.tsx).
type Words = Messages["boardTools"]["preview"];

// A made-up person's name, the same in every language.
const SAMPLE_NAME = "Maya Lee";
const SCORE = 68;

function CheckerPreview({ resume }: Words) {
  return (
    <div className="rounded-2xl bg-white px-4.5 py-4 shadow-[0_1px_2px_rgb(20_24_50/0.06)]">
      <p className="flex items-center justify-between gap-5 border-b border-[#eceef4] pb-3">
        <b>{SAMPLE_NAME}</b>
        <span className="grid flex-[0_1_120px] gap-1.25 [&_i+i]:w-[62%]">
          <i className="h-1.25 rounded-[3px] bg-[#dcdfe8]" />
          <i className="h-1.25 rounded-[3px] bg-[#dcdfe8]" />
        </span>
      </p>
      <ul className="grid gap-2.25 pt-3.25 [&_li]:flex [&_li]:items-center [&_li]:gap-2.5 [&_li]:leading-5 [&_li[data-warn]]:font-semibold [&_li[data-warn]_span]:bg-paint-coral-ink [&_li[data-warn]_span]:text-white [&_span]:grid [&_span]:size-5 [&_span]:flex-none [&_span]:items-center [&_span]:justify-items-center [&_span]:rounded-full [&_span]:bg-(--paint) [&_span]:text-white">
        {[resume.readable, resume.email, resume.column].map((check) => (
          <li key={check}>
            <span>
              <Check size={12} strokeWidth={3.2} />
            </span>
            {check}
          </li>
        ))}
        <li data-warn="">
          <span>
            <TriangleAlert size={12} strokeWidth={2.6} />
          </span>
          {resume.short}
        </li>
      </ul>
    </div>
  );
}

function MatchPreview({ match }: Words) {
  const { number } = useFormat();
  return (
    <div className="rounded-2xl bg-white px-4.5 py-4 shadow-[0_1px_2px_rgb(20_24_50/0.06)]">
      <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-5">
        <div className="grid place-items-center [&_circle+circle]:stroke-(--paint) [&_circle+circle]:[stroke-linecap:round]">
          <svg className="size-26 [rotate:-90deg] [grid-area:1/1]" viewBox="0 0 100 100">
            <circle
              className="fill-none stroke-(--soft) stroke-[9]"
              cx="50"
              cy="50"
              r="44"
              pathLength={100}
            />
            <circle
              className="fill-none stroke-(--soft) stroke-[9]"
              cx="50"
              cy="50"
              r="44"
              pathLength={100}
              strokeDasharray={`${SCORE} 100`}
            />
          </svg>
          <p className="grid justify-items-center text-[11.5px] leading-[1.2] text-neutral-600 [grid-area:1/1]">
            {rich(
              match.score,
              {
                b: (score) => (
                  <b className="font-title text-[38px] leading-[0.95] font-normal! tracking-[-0.02em] text-neutral-950">
                    {score}
                  </b>
                ),
              },
              { score: number(SCORE) },
            )}
          </p>
        </div>
        <div>
          <span className="block text-neutral-600">{match.must}</span>
          <b className="text-[16px]">{fmt(match.found, { count: number(4), total: number(5) })}</b>
          <p className="flex gap-1.25 pt-2.25">
            {[1, 2, 3, 4, 5].map((skill) => (
              <i
                className="h-1.75 max-w-6 flex-1 rounded-full bg-(--soft) data-on:bg-(--paint)"
                key={skill}
                data-on={skill < 5 || undefined}
              />
            ))}
          </p>
        </div>
      </div>
      <p className="mt-3.5! flex! items-center! justify-between! gap-3! border-t! border-[#eceef4]! pt-3! text-[13.5px]!">
        <span>{match.add}</span>{" "}
        <b className="flex-none rounded-full bg-(--soft) px-2.25 py-0.5 text-(--deep)">+12</b>
      </p>
    </div>
  );
}

function ScamPreview({ scam }: Words) {
  return (
    <div className="rounded-2xl bg-white px-4.5 py-4 shadow-[0_1px_2px_rgb(20_24_50/0.06)]">
      <p className="leading-[1.75]">
        {rich(scam.text, {
          b: (sign) => (
            <mark className="rounded-md bg-(--soft) [box-decoration-break:clone] px-1.25 py-0.5 font-medium text-(--deep) [-webkit-box-decoration-break:clone]">
              {sign}
            </mark>
          ),
        })}
      </p>
      <p className="mt-3! flex! items-center! gap-2! border-t! border-[#eceef4]! pt-3! font-semibold! text-(--deep)!">
        <Flag size={14} strokeWidth={2.4} />
        {scam.flags}
      </p>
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
      className="grid h-59 items-center overflow-hidden rounded-[18px] bg-(--soft) p-5 text-[14px] leading-[1.45] max-[1001px]:h-auto max-[1001px]:min-h-59 max-sm:min-h-0 max-sm:p-4 [&_b]:font-semibold [&_p]:m-0"
      aria-hidden
    >
      {Preview ? <Preview {...words} /> : null}
    </div>
  );
}
