"use client";

import { useSyncExternalStore } from "react";
import { FIRST_MONTH } from "@/config/plans";
import { useMe } from "@/features/account/components/use-me";

// The checkout refused the first-month price once: from then on this visit shows the usual one.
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

// Whether this person sees Pro's first month at FIRST_MONTH.priceUsd. Signed out they do while it is on; an account
// gets its own answer from /api/me, and the checkout checks again.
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
