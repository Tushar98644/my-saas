import { Check, TriangleAlert } from "lucide-react";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";
import t from "./tools-page.module.css";

// What each of the large cards gives back, drawn small. Every check, number and flag is what the tool itself says: the
// match score is its own example's, the flags are the ones it finds in this message (tools-page.test.tsx).
type Words = Messages["boardTools"]["preview"];

// A made-up person's name, the same in every language.
const SAMPLE_NAME = "Maya Lee";

function CheckerPreview({ resume }: Words) {
  return (
    <div className={t.checker}>
      <div className={t.sheet}>
        <b>{SAMPLE_NAME}</b>
        {["full", "mid", "head", "full", "long", "mid", "head", "long", "full"].map((line, i) => (
          <i key={i} data-line={line} />
        ))}
      </div>
      <ul>
        {[resume.readable, resume.email, resume.column].map((check) => (
          <li key={check}>
            <Check size={16} strokeWidth={2.4} />
            {check}
          </li>
        ))}
        <li data-warn="">
          <TriangleAlert size={16} strokeWidth={2} />
          {resume.short}
        </li>
      </ul>
    </div>
  );
}

function MatchPreview({ match }: Words) {
  const { number } = useFormat();
  return (
    <div className={t.match}>
      <p>{rich(match.score, { b: (score) => <b>{score}</b> }, { score: number(68) })}</p>
      <div className={t.bar}>
        <i />
      </div>
      <ul>
        <li>
          <span>{match.must}</span>{" "}
          <b>{fmt(match.found, { count: number(4), total: number(5) })}</b>
        </li>
        <li>
          <span>{match.add}</span> <b>+12</b>
        </li>
      </ul>
    </div>
  );
}

function ScamPreview({ scam }: Words) {
  return (
    <div className={t.scam}>
      <p>{rich(scam.text, { b: (sign) => <mark>{sign}</mark> })}</p>
      <b>{scam.flags}</b>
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
