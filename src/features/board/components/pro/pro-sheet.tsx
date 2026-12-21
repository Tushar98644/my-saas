"use client";

// The one Get Pro sheet: every lock on the board opens it in place with openProSheet(). SiteNav mounts the host,
// so any page with the nav has it.
import { useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/features/account/components/use-me";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import { DEFAULT_INTERVAL, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { takeFromAddress } from "../search/address";
import { Sheet } from "../ui/sheet";

// The period PRO_FROM_USD buys: a button that names that price opens the sheet on it.
export const PRO_FROM_PERIOD: BillingInterval = "week";

// months: compared with paying by the month for as long.
export const PRO_PERIODS: { id: BillingInterval; months?: number }[] = [
  { id: "week" },
  { id: "month" },
  { id: "3month", months: 3 },
];

// Someone who signs in to buy comes back with ?pro=<period> (read by the sheet's host).
export const PRO_PARAM = "pro";

// The offer comes when the sheet first opens.
const offer = lazyComponent(() => import("./pro-panel").then((m) => m.ProOffer));

type Ask = { reason: string | null; interval: BillingInterval };
let ask: Ask | null = null;
const listeners = new Set<() => void>();
const show = (next: Ask | null) => {
  ask = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

type Buy = (period?: BillingInterval) => void;
let instead: Buy | null = null;
// The Pricing page is the offer itself: while it is open, every Get Pro button buys there and then.
export function buyInstead(buy: Buy): () => void {
  instead = buy;
  return () => {
    if (instead === buy) instead = null;
  };
}

// reason: one short sentence on what was locked ("The apply link is on Pro."), shown first in the sheet.
export function openProSheet(reason?: string, interval?: BillingInterval) {
  if (instead) instead(interval);
  else show({ reason: reason ?? null, interval: interval ?? DEFAULT_INTERVAL });
}
export function closeProSheet() {
  show(null);
}

export function ProSheetHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => ask,
    () => null,
  );
  const t = useMessages("boardFrame").pro;
  const { user, loading } = useMe();

  // Back from sign-in with ?pro=<period>: the sheet opens on it again, once.
  useEffect(() => {
    if (loading) return;
    const asked = takeFromAddress(PRO_PARAM);
    if (asked === null) return;
    const period = PRO_PERIODS.find((p) => p.id === asked)?.id;
    if (user?.plan === "free") openProSheet(undefined, period);
  }, [loading, user]);

  // Moving to another page closes it.
  useEffect(() => closeProSheet, []);

  return (
    <Sheet
      open={!!current}
      onClose={closeProSheet}
      label={t.title}
      className="inset-y-3 right-3 left-auto h-[calc(100dvh_-_24px)] w-102 overflow-hidden rounded-[24px] max-sm:inset-0 max-sm:h-dvh max-sm:w-[100vw] max-sm:rounded-none [&::backdrop]:bg-[rgb(228_229_238/0.62)] [&::backdrop]:[backdrop-filter:blur(6px)]"
    >
      {current ? (
        <Lazy
          key={current.interval}
          loader={offer}
          wanted
          props={{ reason: current.reason, start: current.interval }}
        />
      ) : null}
    </Sheet>
  );
}
