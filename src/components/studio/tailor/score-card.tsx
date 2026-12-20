"use client";

import { useId } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import type { MatchCheckMessages } from "@/lib/match-check/copy";
import type { MatchScore, ScoreFix } from "@/lib/match-check/score";
import { fixText, partLabel, partNote, scoreLabel } from "@/lib/match-check/score-copy";
import s from "./tailor.module.css";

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
    <section aria-labelledby={titleId} className={`${s.card} ${s.score}`}>
      <div className={s.gauge}>
        <svg aria-hidden viewBox="0 0 120 68">
          <path d="M10 61A50 50 0 0 1 110 61" />
          <path
            data-on=""
            d="M10 61A50 50 0 0 1 110 61"
            pathLength={100}
            strokeDasharray={`${score.score} 200`}
          />
        </svg>
        <p aria-hidden>
          <b>{format.number(score.score)}</b>
          {words.outOf}
        </p>
        <span aria-hidden data-band={score.band}>
          {words.bands[score.band]}
        </span>
      </div>
      <div className={s.scoreWords}>
        <h2 id={titleId}>{words.title}</h2>
        <p className="sr-only">{scoreLabel(score, t, format)}</p>
        <dl className={s.bars}>
          {parts.map((part) => {
            const note = partNote(part.note, t, format);
            return (
              <div key={part.key} title={note}>
                <dt>{partLabel(part, t)}</dt>
                <dd>
                  <i aria-hidden>
                    <i style={{ width: `${(part.got / part.max) * 100}%` }} />
                  </i>
                  <span>
                    <b>{format.number(part.got)}</b>/{format.number(part.max)}
                  </span>
                  <span className="sr-only">{note}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
      {score.fixes.length > 0 ? (
        <div className={s.raise}>
          <h3>{words.fixesTitle}</h3>
          <ul>
            {score.fixes.map((fix) => {
              const text = fixText(fix, t);
              return (
                <li key={`${fix.kind}:${text}`} title={text}>
                  <b aria-hidden>{words.gain.replace("{points}", format.number(fix.points))}</b>
                  <span aria-hidden>{fixName(fix, t)}</span>
                  <span className="sr-only">
                    {text}: {format.plural(words.gainLabel, fix.points)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p>{words.fixesNote}</p>
        </div>
      ) : null}
    </section>
  );
}
