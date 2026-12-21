"use client";

import { create } from "zustand";

export const LINE_FLASH_MS = 2500;

const useFlashed = create<{ id: string | null }>(() => ({ id: null }));
let timer: number | undefined;

export function flashLine(bulletId: string): void {
  if (typeof window === "undefined") return;
  window.clearTimeout(timer);
  useFlashed.setState({ id: bulletId });
  timer = window.setTimeout(() => useFlashed.setState({ id: null }), LINE_FLASH_MS);
}

export function useLineFlash(bulletId: string): boolean {
  return useFlashed(({ id }) => id === bulletId);
}

// Whether a line just changed, for the editor's status message.
export function useLineFlashed(): boolean {
  return useFlashed(({ id }) => id !== null);
}
