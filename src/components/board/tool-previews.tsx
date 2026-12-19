import { Check, Flag, TriangleAlert } from "lucide-react";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";
import t from "./tools-page.module.css";

// What each of the large cards gives back, drawn small as one white result on the card's paint. Every check, number and
// flag is what the tool itself says: the match score is its own example's, the flags are the ones it finds in this
// message (tools-page.test.tsx).
type Words = Messages["boardTools"]["preview"];

// A made-up person's name, the same in every language.
const SAMPLE_NAME = "Maya Lee";
const SCORE = 68;

function CheckerPreview({ resume }: Words) {
  return (
    <div className={t.result}>
      <p className={t.resultTop}>
        <b>{SAMPLE_NAME}</b>
        <span className={t.lines}>
          <i />
          <i />
        </span>
      </p>
      <ul className={t.checks}>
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
    <div className={t.result}>
      <div className={t.score}>
        <div className={t.ring}>
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" pathLength={100} />
            <circle cx="50" cy="50" r="44" pathLength={100} strokeDasharray={`${SCORE} 100`} />
          </svg>
          <p>{rich(match.score, { b: (score) => <b>{score}</b> }, { score: number(SCORE) })}</p>
        </div>
        <div>
          <span>{match.must}</span>
          <b>{fmt(match.found, { count: number(4), total: number(5) })}</b>
          <p className={t.dots}>
            {[1, 2, 3, 4, 5].map((skill) => (
              <i key={skill} data-on={skill < 5 || undefined} />
            ))}
          </p>
        </div>
      </div>
      <p className={t.raise}>
        <span>{match.add}</span> <b>+12</b>
      </p>
    </div>
  );
}

function ScamPreview({ scam }: Words) {
  return (
    <div className={t.result}>
      <p className={t.message}>{rich(scam.text, { b: (sign) => <mark>{sign}</mark> })}</p>
      <p className={t.flags}>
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
    <div className={t.preview} aria-hidden>
      {Preview ? <Preview {...words} /> : null}
    </div>
  );
}
