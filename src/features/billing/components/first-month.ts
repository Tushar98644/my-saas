"use client";

import { useSyncExternalStore } from "react";
import { FIRST_MONTH } from "@/config/plans";
import { useMe } from "@/features/account/components/use-me";

let refused = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function endFirstMonth(): void {
  refused = true;
  listeners.forEach((listener) => listener());
}

export function useFirstMonth(): boolean {
  const { me } = useMe();
  const over = useSyncExternalStore(
    subscribe,
    () => refused,
    () => false,
  );
  if (!FIRST_MONTH.on || over) return false;
  return me?.user ? me.billing.firstMonth === true : true;
}
