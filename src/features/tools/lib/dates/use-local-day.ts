"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// Empty on the server, so its clock can't differ from the reader's.
export function useLocalDay(offsetDays = 0): string {
  return useSyncExternalStore(
    noop,
    () => {
      const day = new Date();
      day.setDate(day.getDate() + offsetDays);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    },
    () => "",
  );
}
