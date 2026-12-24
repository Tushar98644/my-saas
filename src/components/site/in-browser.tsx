"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const never = () => () => {};

// The printed page can't know its address, so `waiting` stands there until the browser has it.
export function InBrowser({ waiting, children }: { waiting: ReactNode; children: ReactNode }) {
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return here ? children : waiting;
}
