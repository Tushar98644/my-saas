"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/features/account/components/use-me";
import { Lazy, lazyComponent, preload } from "@/components/ui/lazy";
import { DEFAULT_INTERVAL, PRICES_USD, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { track } from "@/lib/analytics/client";
import type { ProReason } from "@/lib/analytics/events";
import { readItem, removeItem, writeItem } from "@/lib/browser-storage";
import { takeFromAddress } from "../search/address";
import { CloseIcon, Sheet } from "../ui/sheet";

export const PRO_PERIODS: { id: BillingInterval; months?: number }[] = [
  { id: "week" },
  { id: "month" },
  { id: "3month", months: 3 },
];

// ?pro=first: the first-month price was shown, but the account they came back with may not have it.
export const PRO_PARAM = "pro";
export const PRO_FIRST = "first";
// Kept in this tab, so anyone else's link with ?pro= opens the sheet and never a checkout.
const PRESSED_KEY = "otto:pro-pressed";
export const notePressed = (back: string): void => void writeItem(PRESSED_KEY, back, "session");
function takePressed(back: string): boolean {
  const pressed = readItem(PRESSED_KEY, "session") === back;
  removeItem(PRESSED_KEY, "session");
  return pressed;
}

const offer = lazyComponent(() => import("./pro-panel").then((m) => m.ProOffer));

type Ask = {
  from: ProReason;
  reason?: string;
  interval: BillingInterval;
  buyNow?: { firstMonth: boolean };
};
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

type Buy = (period?: BillingInterval, firstMonth?: boolean, pressed?: boolean) => void;
let instead: Buy | null = null;
export function buyInstead(buy: Buy): () => void {
  instead = buy;
  return () => {
    if (instead === buy) instead = null;
  };
}

export function openProSheet(from: ProReason, reason?: string, interval = DEFAULT_INTERVAL) {
  if (instead) return instead();
  track("pro_sheet_opened", { reason: from });
  show({ from, reason, interval });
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
  const { pro: t, close } = useMessages("boardFrame");
  const { me, user, loading } = useMe();

  // The sheet's code starts on the way down of a press that opens it, or with a page that asks for it.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has(PRO_PARAM)) preload(offer);
    const early = ({ target }: Event) => {
      if (target instanceof Element && target.closest("[data-pro]")) preload(offer);
    };
    const options = { capture: true, passive: true } as const;
    document.addEventListener("pointerdown", early, options);
    return () => document.removeEventListener("pointerdown", early, options);
  }, []);

  useEffect(() => {
    if (loading) return;
    const asked = takeFromAddress(PRO_PARAM);
    if (asked === null) return;
    const pressed = takePressed(asked);
    if (!user) {
      if (!instead) openProSheet("company_page");
      return;
    }
    if (user.plan !== "free") return;
    const first = asked === PRO_FIRST;
    const period = first ? "month" : PRO_PERIODS.find((p) => p.id === asked)?.id;
    if (instead) return instead(period, first, pressed);
    const billing = me?.billing;
    if (first && billing?.firstMonth !== true)
      return openProSheet("sign_in", fmt(t.first.over, { price: `$${PRICES_USD.pro.month}` }));
    const sold =
      billing?.mode !== "disabled" &&
      !billing?.paymentIssue &&
      !!period &&
      !!billing?.offer.pro.includes(period);
    if (pressed && sold) show({ from: "sign_in", interval: period, buyNow: { firstMonth: first } });
    else openProSheet(pressed ? "sign_in" : "company_page", undefined, period);
  }, [loading, me, t, user]);

  useEffect(() => closeProSheet, []);

  return (
    <Sheet
      open={!!current}
      onClose={closeProSheet}
      label={t.title}
      className="inset-y-3 right-3 left-auto h-[calc(100dvh_-_24px)] w-102 overflow-hidden rounded-[24px] max-sm:inset-0 max-sm:h-dvh max-sm:w-[100vw] max-sm:rounded-none [&::backdrop]:bg-[rgb(228_229_238/0.62)] [&::backdrop]:[backdrop-filter:blur(6px)]"
    >
      {current ? (
        <div className="h-full overflow-y-auto overscroll-contain p-6">
          <div className="flex items-start gap-3">
            <h2 className="mr-auto font-title text-[21px] leading-[1.3] font-normal text-balance">
              {current.reason ?? t.why}
            </h2>
            <button
              type="button"
              className="-mt-1.25 -mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-neutral-600 hover:bg-[#eef0f7] pointer-coarse:size-10"
              onClick={closeProSheet}
              aria-label={close}
            >
              <CloseIcon />
            </button>
          </div>
          <Lazy
            key={current.interval}
            loader={offer}
            wanted
            props={{ from: current.from, start: current.interval, buyNow: current.buyNow }}
          />
        </div>
      ) : null}
    </Sheet>
  );
}
