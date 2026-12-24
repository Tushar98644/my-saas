"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Otto } from "@/components/mascot/otto";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import { markTourSeen, welcomesNow } from "./tour-seen";
import type { TourBoard } from "./tour-script";
import { btn } from "../ui/ui";
import { useMessages } from "@/i18n/client";

const busy = () =>
  !!document.querySelector("dialog[open]") ||
  !!document.activeElement?.matches("input, textarea, select");

const director = lazyComponent(() => import("./otto-director").then((m) => m.OttoDirector));

const START = "otto-board-tour:start";
const ASKED_MS = 900;
const WELCOME_MS = 1_200;
export const startTour = () => void window.dispatchEvent(new Event(START));

export function Tour({ board }: { board: TourBoard }) {
  const [welcome, setWelcome] = useState(false);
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
    setSample(false);
  }, [setSample]);

  useEffect(() => {
    window.addEventListener(START, start);
    return () => window.removeEventListener(START, start);
  }, [start]);

  useEffect(() => {
    if (!ready) return;
    const { search } = window.location;
    const asked = new URLSearchParams(search).get("tour") === "1";
    if (!asked && !welcomesNow(search)) return;
    // Asked again when the time comes: by then they may have searched or opened a job.
    const greet = () => {
      if (welcomesNow(window.location.search) && !busy()) setWelcome(true);
    };
    const timer = window.setTimeout(asked ? start : greet, asked ? ASKED_MS : WELCOME_MS);
    return () => window.clearTimeout(timer);
  }, [ready, start]);

  const on = welcome || run > 0;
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
