"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Otto } from "@/components/mascot/otto";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import { markTourSeen, welcomesNow } from "./tour-seen";
import type { TourBoard } from "./tour-script";
import { btn } from "../ui/ui";
import { useMessages } from "@/i18n/client";

// Someone typing, or with a sheet open, is not interrupted: the welcome waits for another visit.
const busy = () =>
  !!document.querySelector("dialog[open]") ||
  !!document.activeElement?.matches("input, textarea, select");

// The tour itself comes when someone starts it: most visits never do.
const director = lazyComponent(() => import("./otto-director").then((m) => m.OttoDirector));

const START = "otto-board-tour:start";
const ASKED_MS = 900;
// The page is seen first, then the welcome.
const WELCOME_MS = 1_200;
export const startTour = () => void window.dispatchEvent(new Event(START));

// Otto's welcome on a first visit, and the tour of the real board behind it.
export function Tour({ board }: { board: TourBoard }) {
  const [welcome, setWelcome] = useState(false);
  // Which tour is on, from 1: starting again begins a new one.
  const [run, setRun] = useState(0);
  const { ready, setSample } = board;

  const start = useCallback(() => {
    markTourSeen();
    setWelcome(false);
    setRun((n) => n + 1);
  }, []);
  const close = useCallback(() => {
    markTourSeen();
    setWelcome(false);
    setRun(0);
    // Closed halfway, the sample resume's scores go with it.
    setSample(false);
  }, [setSample]);

  useEffect(() => {
    window.addEventListener(START, start);
    return () => window.removeEventListener(START, start);
  }, [start]);

  // The welcome opens by itself only on a first visit to the plain board (tour-seen.ts); a ?tour=1 link starts the tour.
  useEffect(() => {
    if (!ready) return;
    const { search } = window.location;
    const asked = new URLSearchParams(search).get("tour") === "1";
    if (!asked && !welcomesNow(search)) return;
    // Asked again when the time comes: by then they may have searched, opened a job or started the tour.
    const greet = () => {
      if (welcomesNow(window.location.search) && !busy()) setWelcome(true);
    };
    const timer = window.setTimeout(asked ? start : greet, asked ? ASKED_MS : WELCOME_MS);
    return () => window.clearTimeout(timer);
  }, [ready, start]);

  const on = welcome || run > 0;
  // Escape ends the welcome or the tour, and nothing behind it.
  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [on, close]);

  return (
    <>
      {welcome ? <Welcome onStart={start} onSkip={close} /> : null}
      {run > 0 ? (
        <Lazy key={run} loader={director} wanted props={{ board, onClose: close }} />
      ) : null}
    </>
  );
}

function Welcome({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const t = useMessages("boardHome").tour;
  const ref = useRef<HTMLDialogElement>(null);
  // Focus goes in, stays inside, and comes back when it closes.
  useLayoutEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="fixed inset-0 grid h-dvh max-h-none w-full max-w-none animate-[board-fade_0.4s_ease-out_backwards] place-items-center bg-[rgb(247_247_251/0.82)] text-neutral-950 backdrop:bg-transparent max-sm:items-end max-sm:justify-items-center max-sm:pb-[max(16px,env(safe-area-inset-bottom))]"
      data-otto-dock
      aria-labelledby="otto-welcome"
      onCancel={onSkip}
    >
      <div className="w-[min(440px,calc(100vw_-_32px))] animate-[board-rise_0.6s_cubic-bezier(0.2,0.8,0.2,1)_0.1s_backwards] rounded-[24px] bg-white px-7 pt-7 pb-6 text-center shadow-pop [&_h2]:mx-0 [&_h2]:mt-1.5 [&_h2]:mb-2.5 [&_h2]:font-title [&_h2]:text-[40px] [&_h2]:leading-none [&_h2]:font-normal [&_p]:mx-auto [&_p]:mt-0 [&_p]:mb-5.5 [&_p]:max-w-[30ch] [&_p]:text-[15.5px] [&_p]:text-neutral-600">
        <div className="flex justify-center">
          <Otto pose="wave" size={132} lively />
        </div>
        <h2 id="otto-welcome">{t.hello}</h2>
        <p>{t.intro}</p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            className={btn("ink", "lg", "h-11.5 w-full px-3.5 text-[14px]")}
            onClick={onStart}
          >
            {t.start}
          </button>
          <button
            type="button"
            className="cursor-pointer p-2 text-[14px] text-neutral-600 hover:text-neutral-950"
            onClick={onSkip}
          >
            {t.skip}
          </button>
        </div>
      </div>
    </dialog>
  );
}
