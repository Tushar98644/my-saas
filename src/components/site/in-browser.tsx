"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const never = () => () => {};

// Parts that start from the page's address (?checkout=, ?tab=, #plan), which the printed page can't know: the page is
// printed with `waiting` in their place, and they are drawn, address in hand, once the browser has it.
export function InBrowser({ waiting, children }: { waiting: ReactNode; children: ReactNode }) {
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return here ? children : waiting;
}
