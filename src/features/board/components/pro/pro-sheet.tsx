"use client";

// The one Get Pro sheet: every lock on the board opens it in place with openProSheet(). SiteNav mounts the host,
// so any page with the nav has it.
import { useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/features/account/components/use-me";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import { DEFAULT_INTERVAL, PRICES_USD, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { takeFromAddress } from "../search/address";
import { Sheet } from "../ui/sheet";

// months: compared with paying by the month for as long.
export const PRO_PERIODS: { id: BillingInterval; months?: number }[] = [
  { id: "week" },
  { id: "month" },
  { id: "3month", months: 3 },
];

// Someone who signs in to buy comes back with ?pro=<period> (read by the sheet's host), or ?pro=first when the page
// showed the first-month price: the account they came back with may not have it.
export const PRO_PARAM = "pro";
export const PRO_FIRST = "first";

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

type Buy = (period?: BillingInterval, firstMonth?: boolean) => void;
let instead: Buy | null = null;
// The Pricing page is the offer itself: while it is open, every Get Pro button buys there and then.
export function buyInstead(buy: Buy): () => void {
  instead = buy;
  return () => {
    if (instead === buy) instead = null;
  };
}

// reason: what Pro opens here ("Get the apply link for this job at Stripe"), shown first in the sheet.
export function openProSheet(reason?: string, interval?: BillingInterval, firstMonth?: boolean) {
  if (instead) instead(interval, firstMonth);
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
  const { me, user, loading } = useMe();

  // Back from sign-in with ?pro=<period>: the sheet opens on it again, once.
  useEffect(() => {
    if (loading) return;
    const asked = takeFromAddress(PRO_PARAM);
    if (asked === null) return;
    if (user?.plan !== "free") return;
    const first = asked === PRO_FIRST;
    const period = first ? "month" : PRO_PERIODS.find((p) => p.id === asked)?.id;
    const gone = first && me?.billing.firstMonth !== true;
    openProSheet(
      gone ? fmt(t.first.over, { price: `$${PRICES_USD.pro.month}` }) : undefined,
      period,
      first,
    );
  }, [loading, me, t, user]);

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
