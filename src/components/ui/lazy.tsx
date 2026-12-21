"use client";

import { useEffect, useState, useSyncExternalStore, type ComponentType } from "react";
import {
  createStepLoader,
  type StepLoader,
  type StepLoadState,
} from "@/features/studio/components/step-loader";

// Starts a download early, for parts that show without a click.
export function preload<T>(loader: StepLoader<T>): void {
  if (typeof window !== "undefined") void loader.load().catch(() => {});
}

export function lazyModule<T>(importer: () => Promise<T>): StepLoader<T> {
  return createStepLoader(importer);
}

export function lazyComponent<P extends object>(
  importer: () => Promise<ComponentType<P>>,
): StepLoader<ComponentType<P>> {
  return createStepLoader(importer);
}

const IDLE_TIMEOUT_MS = 4_000;

export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS });
    return () => window.cancelIdleCallback(id);
  }
  const timer = window.setTimeout(run, IDLE_TIMEOUT_MS / 2);
  return () => window.clearTimeout(timer);
}

// Runs at the first sign of a person on the page (a move, a touch, a key, a scroll), at once from then on: what only
// they can ask for isn't part of a page's first load.
const SIGNS = ["pointermove", "pointerdown", "keydown", "wheel", "scroll"] as const;
let used = false;
const waiting = new Set<() => void>();
const onSign = () => {
  used = true;
  for (const sign of SIGNS) window.removeEventListener(sign, onSign, true);
  for (const run of waiting) run();
  waiting.clear();
};
export function whenUsed(run: () => void): () => void {
  if (used) {
    run();
    return () => {};
  }
  if (!waiting.size)
    for (const sign of SIGNS)
      window.addEventListener(sign, onSign, { capture: true, passive: true });
  waiting.add(run);
  return () => void waiting.delete(run);
}

export function useOpenedOnce(open: boolean): boolean {
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return opened || open;
}

function useLoadWhen<T>(
  loader: StepLoader<T>,
  wanted: boolean,
  status: StepLoadState<T>["status"],
) {
  useEffect(() => {
    if (loader.getState().status === "ready") return;
    const load = () => void loader.load().catch(() => {});
    if (wanted) {
      load();
      return;
    }
    return whenUsed(load);
  }, [loader, wanted]);

  // A failed download is tried again on the next click or key press, not only after a reload.
  useEffect(() => {
    if (!wanted || status !== "failed") return;
    const retry = () => void loader.load().catch(() => {});
    const options = { capture: true } as const;
    window.addEventListener("pointerdown", retry, options);
    window.addEventListener("keydown", retry, options);
    return () => {
      window.removeEventListener("pointerdown", retry, options);
      window.removeEventListener("keydown", retry, options);
    };
  }, [loader, wanted, status]);
}

// Loads at once when wanted, else once the page is used; null until the code is in.
export function useLazy<T>(loader: StepLoader<T>, wanted: boolean): T | null {
  const state = useSyncExternalStore(loader.subscribe, loader.getState, loader.getState);
  useLoadWhen(loader, wanted, state.status);
  return state.status === "ready" ? state.value : null;
}

export function Lazy<P extends object>({
  loader,
  wanted,
  props,
}: {
  loader: StepLoader<ComponentType<P>>;
  wanted: boolean;
  props: P;
}) {
  const state = useSyncExternalStore(loader.subscribe, loader.getState, loader.getState);
  useLoadWhen(loader, wanted, state.status);
  if (!wanted || state.status !== "ready") return null;
  const Component = state.value;
  return <Component {...props} />;
}
