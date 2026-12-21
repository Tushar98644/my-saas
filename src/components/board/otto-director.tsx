"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Otto, type OttoPose } from "@/components/mascot/otto";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { CHAPTERS, type Chapter, type Director, type DirectorBoard, playTour } from "./tour-script";
import { markTourSeen, welcomesNow } from "./tour-seen";
import { useBoardWords } from "./words";
import { btn } from "./ui";
import { RollingNumber } from "./rolling-number";
import type { BoardJob } from "./types";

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
    window.addEventListener(START_TOUR, start);
    return () => window.removeEventListener(START_TOUR, start);
  }, [start]);

  useEffect(() => {
    if (!board.ready) return;
    // The welcome opens by itself only on a first visit to the plain board (tour-seen.ts). The tour's own buttons and a
    // ?tour=1 link start it straight away.
    const { search } = window.location;
    const asked = new URLSearchParams(search).get("tour") === "1";
    const first = !asked && welcomesNow(search);
    const timer = window.setTimeout(
      () => {
        if (asked) start();
        else setMode(first ? "welcome" : "done");
      },
      asked || first ? 900 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [board.ready, start]);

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
        className="fixed inset-0 z-80 grid animate-[board-fade_0.4s_ease-out_backwards] place-items-center bg-[rgb(247_247_251/0.82)] max-sm:items-end max-sm:justify-items-center max-sm:pb-[max(16px,env(safe-area-inset-bottom))]"
        data-otto-dock
        role="dialog"
        aria-modal="true"
        aria-labelledby="otto-welcome"
      >
        <div className="w-[min(440px,calc(100vw_-_32px))] animate-[board-rise_0.6s_cubic-bezier(0.2,0.8,0.2,1)_0.1s_backwards] rounded-[24px] bg-white px-7 pt-7 pb-6 text-center shadow-pop [&_h2]:mx-0 [&_h2]:mt-1.5 [&_h2]:mb-2.5 [&_h2]:font-title [&_h2]:text-[40px] [&_h2]:leading-none [&_h2]:font-normal [&_p]:mx-auto [&_p]:mt-0 [&_p]:mb-5.5 [&_p]:max-w-[30ch] [&_p]:text-[15.5px] [&_p]:text-neutral-600">
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Otto pose="wave" size={132} lively />
          </div>
          <h2 id="otto-welcome">{t.hello}</h2>
          <p>{t.intro}</p>
          <div className="b-w-actions flex flex-col gap-2">
            <button
              type="button"
              className={btn("ink", "lg", "h-11.5 w-full px-3.5 text-[14px]")}
              onClick={start}
              autoFocus
            >
              {t.start}
            </button>
            <button
              type="button"
              className="cursor-pointer p-2 text-[14px] text-neutral-600 hover:text-neutral-950"
              onClick={close}
            >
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
      <div
        className="fixed top-19 left-[50%] z-66 flex [transform:translateX(-50%)] animate-[board-pill-in_0.5s_cubic-bezier(0.2,0.8,0.2,1)_backwards] items-center gap-3.5 rounded-full bg-white p-1.5 text-[13.5px] whitespace-nowrap shadow-pop"
        data-otto-dock
        role="region"
        aria-label={t.label}
      >
        <span className="grid size-8 flex-none place-items-center overflow-hidden rounded-full bg-[#f3f4f8]">
          <Otto pose="wave" size={40} animated={false} />
        </span>
        <span className="flex min-w-28 flex-col leading-[1.2]">
          <b className="font-semibold">{chapter === "intro" ? t.welcome : t[CHAPTERS[index]!]}</b>
          <span className="text-[11.5px] text-soft">
            {playing
              ? fmt(t.step, { step: chapter === "intro" ? 0 : index + 1, steps: CHAPTERS.length })
              : t.paused}
          </span>
        </span>
        <span className="flex items-center gap-1.25" aria-hidden>
          {CHAPTERS.map((c, i) => (
            <i
              key={c}
              className={cn(
                "size-1.5 rounded-[3px] bg-neutral-200 [transition:width_0.4s_cubic-bezier(0.2,0.8,0.2,1),background_0.3s]",
                chapter !== "intro" && i < index && "bg-neutral-950",
                chapter !== "intro" && i === index && "w-5.5 bg-neutral-950",
              )}
            />
          ))}
        </span>
        <span className="h-5 w-px bg-neutral-200" />
        <button
          type="button"
          className="grid size-8 flex-none cursor-pointer place-items-center rounded-full bg-[#eef0f7] text-neutral-950 hover:bg-[#e2e5f0]"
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
        <button
          type="button"
          className="grid size-8 flex-none cursor-pointer place-items-center rounded-full bg-[#eef0f7] text-neutral-950 hover:bg-[#e2e5f0]"
          onClick={close}
          aria-label={t.close}
        >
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
          className={cn(
            "b-guide pointer-events-none fixed top-0 left-0 z-65 flex w-93 items-end gap-1 [transition:transform_0.9s_cubic-bezier(0.2,0.8,0.2,1),opacity_0.4s] max-sm:w-[calc(100vw_-_24px)]",
            spot.flip && "b-flip flex-row-reverse",
          )}
          style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
          aria-live="polite"
        >
          <div style={{ flex: "none", marginBottom: -4 }}>
            <Otto pose={pose} size={92} lively />
          </div>
          <div className="pointer-events-auto relative mb-4 min-h-13 flex-1 rounded-[14px] bg-white px-3.5 pt-2.5 pb-3 text-[14.5px] leading-[1.45] text-neutral-950 shadow-pop before:absolute before:bottom-4 before:-left-1.25 before:size-2.5 before:[transform:rotate(45deg)] before:bg-white before:shadow-[-1px_1px_0_rgb(0_0_0/0.06)] in-[.b-guide.b-flip]:before:-right-1.25 in-[.b-guide.b-flip]:before:left-auto in-[.b-guide.b-flip]:before:shadow-[1px_-1px_0_rgb(0_0_0/0.06)]">
            <small className="mb-0.5 block text-[11.5px] font-semibold text-soft">Otto</small>
            {typed}
            {typed.length < line.length ? (
              <span className="ml-0.5 inline-block h-3.5 w-0.5 bg-neutral-950 [vertical-align:-2px] opacity-50" />
            ) : null}
          </div>
        </div>
      ) : null}

      <div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-70 [transition:transform_0.7s_cubic-bezier(0.2,0.8,0.2,1),opacity_0.3s]"
        style={{
          transform: `translate(${paw.x}px, ${paw.y}px)`,
          opacity: paw.on && playing ? 1 : 0,
        }}
      >
        <span
          key={paw.tap}
          className="absolute -top-4.5 -left-4.5 size-9 animate-[board-tap_0.52s_ease-out_forwards] rounded-full border-2 border-black/35"
        />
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

// The tour's last step: the job lands in the applications board.
const STAGES = ["saved", "applied", "interview", "offer"] as const;

export function Tracker({ job }: { job: BoardJob }) {
  const t = useBoardWords().t.jobs;
  const counts = [3, 11, 2, 0];
  return (
    <div
      id="board-tracker"
      className="fixed top-21 right-7 z-55 w-[min(520px,calc(100vw_-_56px))] animate-[board-slide-in_0.48s_cubic-bezier(0.2,0.8,0.2,1)_backwards] rounded-2xl bg-white p-4 shadow-pop"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <b>{t.myApplications}</b>
        <span className="text-[13px] whitespace-nowrap text-[#616161] [&::first-letter]:uppercase">
          {t.sample}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(4,1fr)] gap-2">
        {STAGES.map((stage, i) => (
          <div
            key={stage}
            className="min-h-32 rounded-xl bg-mist p-2 [&_header]:mb-2 [&_header]:flex [&_header]:justify-between [&_header]:text-[12px] [&_header]:font-semibold [&_header]:text-neutral-600"
          >
            <header>
              {t.stages[stage]}
              <span>
                {i === 1 ? <RollingNumber value={12} from={11} duration={700} /> : counts[i]}
              </span>
            </header>
            {i === 1 ? (
              <div className="animate-[board-drop_0.7s_cubic-bezier(0.2,0.9,0.25,1.15)_0.35s_backwards] rounded-[9px] bg-white p-2 text-[11.5px] text-neutral-600 shadow-[0_0_0_1.5px_var(--color-neutral-300),var(--shadow-lift)]">
                <b className="block text-[12px] text-neutral-950">{job.company}</b>
                {job.title}
              </div>
            ) : null}
            {Array.from({ length: Math.min(counts[i]!, 2) }, (_, k) => (
              <div key={k} className="mb-1.5 h-8.5 rounded-[9px] bg-white/65" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
