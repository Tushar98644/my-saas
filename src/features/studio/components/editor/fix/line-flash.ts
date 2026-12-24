"use client";

import { create } from "zustand";

const LINE_FLASH_MS = 2500;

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

export function useLineFlashed(): boolean {
  return useFlashed(({ id }) => id !== null);
}
