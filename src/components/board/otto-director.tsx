"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Otto, type OttoPose } from "@/components/mascot/otto";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { CHAPTERS, type Chapter, type Director, type DirectorBoard, playTour } from "./tour-script";
import { markTourSeen, welcomesNow } from "./tour-seen";
import { useBoardWords } from "./words";

type Mode = "idle" | "welcome" | "playing" | "paused" | "done";

export const START_TOUR = "otto-board-tour:start";
const GUIDE_W = 360;
const GUIDE_H = 118;

class Stopped extends Error {
  constructor() {
    super("stopped");
    this.name = "AbortError";
  }
}

function scrollToY(y: number, ms = 900): Promise<void> {
  const start = window.scrollY;
  const to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
  if (Math.abs(to - start) < 4) return Promise.resolve();
  const t0 = performance.now();
  return new Promise((resolve) => {
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start + (to - start) * e);
      if (p < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

type Spot = { x: number; y: number; flip: boolean };
export type Side = "below" | "left" | "right" | "over";

// Where Otto stands: on the named side of the part he talks about, kept on screen.
function spotFor(rect: DOMRect, side: Side): Spot {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clampX = (x: number) => Math.max(12, Math.min(x, vw - GUIDE_W - 12));
  const clampY = (y: number) => Math.max(118, Math.min(y, vh - GUIDE_H - 12));
  if (side === "over")
    return {
      x: clampX(rect.left + (rect.width - GUIDE_W) / 2),
      y: clampY(Math.max(rect.top, 0) + 24),
      flip: false,
    };
  if (side === "left")
    return { x: clampX(rect.left - GUIDE_W - 12), y: clampY(rect.top + 40), flip: true };
  if (side === "right")
    return { x: clampX(rect.right + 12), y: clampY(rect.top + 40), flip: false };
  if (rect.bottom + 10 + GUIDE_H > vh && rect.left > GUIDE_W + 24) {
    return { x: clampX(rect.left - GUIDE_W - 12), y: clampY(rect.top + 40), flip: true };
  }
  const wide = rect.width > vw * 0.5;
  const x = wide ? rect.right - GUIDE_W - 24 : rect.left + (rect.width - GUIDE_W) / 2;
  return { x: clampX(x), y: clampY(rect.bottom + 10), flip: false };
}

// Otto runs the real page: his paw moves to real controls and clicks them, he types into the real search box, and
// the board answers with real jobs. He walks beside whatever he is showing. Any touch, key or wheel from the
// visitor pauses him.
export function OttoDirector({ board }: { board: DirectorBoard }) {
  const t = useBoardWords().t.tour;
  const [mode, setMode] = useState<Mode>("idle");
  // Opened by itself on a first visit, the welcome waits for an answer; asked for, it counts down and starts.
  const [waits, setWaits] = useState(false);
  const [line, setLine] = useState("");
  // How much of which line is typed: a new line starts from nothing.
  const [typing, setTyping] = useState({ line: "", n: 0 });
  const typed = typing.line === line ? line.slice(0, typing.n) : "";
  const [pose, setPose] = useState<OttoPose>("wave");
  const [chapter, setChapter] = useState<Chapter>("intro");
  const [spot, setSpot] = useState<Spot>({ x: 0, y: 0, flip: false });
  const [paw, setPaw] = useState({ x: -80, y: -80, on: false, tap: 0 });
  const stop = useRef<AbortController | null>(null);
  const boardRef = useRef(board);
  useEffect(() => {
    boardRef.current = board;
  });

  useEffect(() => {
    if (!line) return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 2;
      setTyping({ line, n: i });
      if (i >= line.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [line]);

  const start = useCallback(() => {
    markTourSeen();
    stop.current?.abort();
    const controller = new AbortController();
    stop.current = controller;
    const signal = controller.signal;
    setMode("playing");

    const check = () => {
      if (signal.aborted) throw new Stopped();
    };
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, ms);
        signal.addEventListener(
          "abort",
          () => {
            window.clearTimeout(timer);
            reject(new Stopped());
          },
          { once: true },
        );
      });
    const find = (selector: string) => document.querySelector<HTMLElement>(selector);
    const bring = async (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (r.top < 120 || r.bottom > window.innerHeight - 140) {
        await scrollToY(window.scrollY + r.top - Math.min(200, window.innerHeight * 0.26));
      }
      check();
    };
    const standBy = (selector: string, side: Side = "below") => {
      const el = find(selector);
      if (el) setSpot(spotFor(el.getBoundingClientRect(), side));
    };
    const pointAt = async (selector: string) => {
      const el = find(selector);
      if (!el) return null;
      await bring(el);
      const r = el.getBoundingClientRect();
      setPaw((p) => ({
        ...p,
        on: true,
        x: r.left + Math.min(r.width * 0.5, 110),
        y: r.top + r.height * 0.55,
      }));
      await wait(700);
      return el;
    };

    const director: Director = {
      wait,
      say: (text, nextPose, near, side) => {
        check();
        setLine(text);
        if (nextPose) setPose(nextPose);
        if (near) standBy(near, side);
      },
      chapter: setChapter,
      point: async (selector) => {
        await pointAt(selector);
      },
      click: async (selector) => {
        const el = await pointAt(selector);
        check();
        setPaw((p) => ({ ...p, tap: p.tap + 1 }));
        await wait(160);
        el?.click();
        await wait(240);
      },
      type: async (selector, text, set) => {
        await pointAt(selector);
        check();
        setPaw((p) => ({ ...p, tap: p.tap + 1 }));
        for (let i = 1; i <= text.length; i++) {
          set(text.slice(0, i));
          await wait(55 + (text[i - 1] === " " ? 40 : 0));
        }
      },
      scrollTo: async (selector, offset = 120) => {
        const el = find(selector);
        if (!el) return;
        await scrollToY(window.scrollY + el.getBoundingClientRect().top - offset);
        check();
      },
      stand: standBy,
      hidePaw: () => setPaw((p) => ({ ...p, on: false })),
      board: () => boardRef.current,
    };

    playTour(director, t)
      .then(() => {
        setMode("done");
        setPaw((p) => ({ ...p, on: false }));
      })
      .catch((error: Error) => {
        if (error.name !== "AbortError") console.warn(error);
      });
  }, [t]);

  const pause = useCallback(() => {
    if (!stop.current || stop.current.signal.aborted) return;
    stop.current.abort();
    setPaw((p) => ({ ...p, on: false }));
    setMode("paused");
  }, []);

  const close = useCallback(() => {
    markTourSeen();
    stop.current?.abort();
    setPaw((p) => ({ ...p, on: false }));
    setMode("done");
    boardRef.current.setPlaying(false);
  }, []);

  useEffect(() => {
    const onStart = () => {
      setWaits(false);
      setMode("welcome");
    };
    window.addEventListener(START_TOUR, onStart);
    return () => window.removeEventListener(START_TOUR, onStart);
  }, [start]);

  useEffect(() => {
    if (!board.ready) return;
    // By itself only on a first visit to the plain board (tour-seen.ts); else from its button or a ?tour=1 link.
    const { search } = window.location;
    const asked = new URLSearchParams(search).get("tour") === "1";
    const first = !asked && welcomesNow(search);
    const timer = window.setTimeout(
      () => {
        setWaits(first);
        setMode(asked || first ? "welcome" : "done");
      },
      asked || first ? 900 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [board.ready]);

  // A welcome someone asked for starts the tour after a short count, unless they choose first.
  useEffect(() => {
    if (mode !== "welcome" || waits) return;
    const timer = window.setTimeout(start, 3300);
    return () => window.clearTimeout(timer);
  }, [mode, waits, start]);

  // Escape closes the welcome or the tour.
  useEffect(() => {
    if (mode === "idle" || mode === "done") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, close]);

  useEffect(() => {
    if (mode !== "playing") return;
    const onInput = (event: Event) => {
      if (!event.isTrusted) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("[data-otto-dock]")) return;
      pause();
    };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    for (const name of events)
      window.addEventListener(name, onInput, { passive: true, capture: true });
    return () => {
      for (const name of events) window.removeEventListener(name, onInput, { capture: true });
    };
  }, [mode, pause]);

  if (mode === "idle" || mode === "done") return null;

  if (mode === "welcome") {
    return (
      <div
        className={s.scrim}
        data-otto-dock
        role="dialog"
        aria-modal="true"
        aria-labelledby="otto-welcome"
      >
        <div className={s.welcome}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Otto pose="wave" size={132} lively />
          </div>
          <h2 id="otto-welcome">{t.hello}</h2>
          <p>{t.intro}</p>
          <div className={s.wActions}>
            <button
              type="button"
              className={cn(s.btn, s.fern)}
              style={{ position: "relative", overflow: "hidden" }}
              onClick={start}
              autoFocus
            >
              {waits ? null : <span className={s.countdown} aria-hidden />}
              {t.start}
            </button>
            <button type="button" className={s.later} onClick={close}>
              {t.skip}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const index = Math.max(
    0,
    CHAPTERS.findIndex((c) => c === chapter),
  );
  const playing = mode === "playing";

  return (
    <>
      <div className={s.pill} data-otto-dock role="region" aria-label={t.label}>
        <span className={s.pillFace}>
          <Otto pose="wave" size={40} animated={false} />
        </span>
        <span className={s.pillText}>
          <b>{chapter === "intro" ? t.welcome : t[CHAPTERS[index]!]}</b>
          <span>
            {playing
              ? fmt(t.step, { step: chapter === "intro" ? 0 : index + 1, steps: CHAPTERS.length })
              : t.paused}
          </span>
        </span>
        <span className={s.dots} aria-hidden>
          {CHAPTERS.map((c, i) => (
            <i
              key={c}
              className={cn(
                chapter !== "intro" && i < index && s.done,
                chapter !== "intro" && i === index && s.now,
              )}
            />
          ))}
        </span>
        <span className={s.pillSep} />
        <button
          type="button"
          className={s.icon}
          onClick={playing ? pause : start}
          aria-label={playing ? t.pause : t.play}
        >
          {playing ? (
            <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
              <path
                d="M1.5 1v10M8.5 1v10"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
              <path d="M1 .8v10.4L9.4 6z" fill="currentColor" />
            </svg>
          )}
        </button>
        <button type="button" className={s.icon} onClick={close} aria-label={t.close}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            <path
              d="M1 1l8 8M9 1L1 9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {playing ? (
        <div
          className={cn(s.guide, spot.flip && s.flip)}
          style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
          aria-live="polite"
        >
          <div style={{ flex: "none", marginBottom: -4 }}>
            <Otto pose={pose} size={92} lively />
          </div>
          <div className={s.say}>
            <small>Otto</small>
            {typed}
            {typed.length < line.length ? <span className={s.caret} /> : null}
          </div>
        </div>
      ) : null}

      <div
        aria-hidden
        className={s.paw}
        style={{
          transform: `translate(${paw.x}px, ${paw.y}px)`,
          opacity: paw.on && playing ? 1 : 0,
        }}
      >
        <span key={paw.tap} className={s.tap} />
        <svg
          width="26"
          height="30"
          viewBox="0 0 30 34"
          style={{ filter: "drop-shadow(0 6px 10px rgb(0 0 0 / .25))" }}
        >
          <path
            d="M3 2l22 13.5-9.6 2.2 5.6 11.2-4.6 2.3-5.6-11.4L3.6 26z"
            fill="#0a0a0a"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </>
  );
}
