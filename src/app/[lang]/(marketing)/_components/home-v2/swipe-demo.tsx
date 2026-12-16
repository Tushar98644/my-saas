"use client";

import { useRef, useState, type PointerEvent } from "react";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import s from "./swipe-demo.module.css";

export type DemoJob = { co: string; title: string; place: string; why: string; strong: boolean };

export type SwipeDemoWords = {
  sr: string;
  hint: string;
  pass: string;
  save: string;
  stampYes: string;
  stampNo: string;
  picks: string;
  picksEmpty: string;
  done: string;
  again: string;
  left: string;
  tailor: string;
  strong: string;
  good: string;
};

// How far the card is dragged before letting go sends it; shorter is a tap.
const THRESHOLD = 90;
const SLOP = 6;
const LEAVE_MS = 220;

// The home page's sample deck: the three sample jobs to pass or save, so a visitor feels the Jobs page before signing up.
export function SwipeDemo({ jobs, words }: { jobs: readonly DemoJob[]; words: SwipeDemoWords }) {
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState<readonly DemoJob[]>([]);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const job = jobs[index] ?? null;

  function send(direction: "left" | "right") {
    if (!job || leaving) return;
    const target = job;
    const finish = () => {
      setLeaving(null);
      setDx(0);
      if (direction === "right") setSaved((list) => [...list, target]);
      setIndex((i) => i + 1);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    setLeaving(direction);
    setTimeout(finish, LEAVE_MS);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    start.current = { x: event.clientX, moved: false };
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const from = start.current;
    if (!from) return;
    const moved = event.clientX - from.x;
    if (!from.moved && Math.abs(moved) > SLOP) {
      from.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (from.moved) setDx(moved);
  }

  function onPointerUp() {
    const from = start.current;
    start.current = null;
    setDragging(false);
    if (!from?.moved) return;
    if (dx > THRESHOLD) send("right");
    else if (dx < -THRESHOLD) send("left");
    else setDx(0);
  }

  const offset = leaving === "right" ? 420 : leaving === "left" ? -420 : dx;
  const lean = Math.max(-1, Math.min(1, offset / THRESHOLD));

  return (
    <div className={s.demo}>
      <p className="sr-only">{words.sr}</p>
      <div className={s.deckCol}>
        {job ? (
          <>
            <div className={s.top}>
              <span>{words.hint}</span>
              <span className={s.left}>
                {fmt(words.left, { count: String(jobs.length - index) })}
              </span>
            </div>
            <div className={s.stack}>
              {index < jobs.length - 1 ? <div aria-hidden className={s.behind} /> : null}
              <article
                key={job.co}
                className={s.card}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  transform: `translateX(${offset}px) rotate(${offset / 22}deg)`,
                  transition: dragging ? "none" : `transform ${LEAVE_MS}ms ease`,
                }}
              >
                <span
                  aria-hidden
                  className={cn(s.stamp, s.yes)}
                  style={{ opacity: Math.max(0, lean) }}
                >
                  {words.stampYes}
                </span>
                <span
                  aria-hidden
                  className={cn(s.stamp, s.no)}
                  style={{ opacity: Math.max(0, -lean) }}
                >
                  {words.stampNo}
                </span>
                <span className={cn(s.fit, job.strong && s.strong)}>
                  <i />
                  {job.strong ? words.strong : words.good}
                </span>
                <div className={s.who}>
                  <span aria-hidden className={s.mono}>
                    {job.co.slice(0, 1)}
                  </span>
                  <div>
                    <p className={s.title}>{job.title}</p>
                    <p className={s.meta}>
                      <b>{job.co}</b> · {job.place}
                    </p>
                  </div>
                </div>
                <p className={s.why}>{job.why}</p>
              </article>
            </div>
            <div className={s.buttons}>
              <button type="button" className={s.btn} onClick={() => send("left")}>
                <span className={cn(s.round, s.passR)} aria-hidden>
                  <svg viewBox="0 0 24 24">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </span>
                {words.pass}
              </button>
              <button type="button" className={s.btn} onClick={() => send("right")}>
                <span className={cn(s.round, s.saveR)} aria-hidden>
                  <svg viewBox="0 0 24 24">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                {words.save}
              </button>
            </div>
          </>
        ) : (
          <div className={s.done}>
            <p>{words.done}</p>
            <button
              type="button"
              className={s.again}
              onClick={() => {
                setIndex(0);
                setSaved([]);
              }}
            >
              {words.again}
            </button>
          </div>
        )}
      </div>
      <div className={s.picks}>
        <p className={s.picksT}>
          {words.picks}
          {saved.length > 0 ? ` (${saved.length})` : ""}
        </p>
        {saved.length === 0 ? (
          <p className={s.empty}>{words.picksEmpty}</p>
        ) : (
          <ul>
            {saved.map((pick) => (
              <li key={pick.co}>
                <p className={s.pickT}>{pick.title}</p>
                <p className={s.meta}>
                  <b>{pick.co}</b>
                </p>
                <span className={s.tailor}>{words.tailor}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
