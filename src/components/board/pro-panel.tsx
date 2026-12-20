"use client";

// How long Pro runs and the button that buys it: one panel, on the Pricing page and in the Get Pro sheet.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useBillingRedirect } from "@/components/account/use-billing-redirect";
import { meSnapshot, refreshMe, useMe } from "@/components/account/use-me";
import { DEFAULT_INTERVAL, PRICES_USD, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { perWeekUsd } from "@/lib/billing/prices";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { APP_PATHS, BOARD_PATHS, useBoardHref } from "./links";

// months: compared with paying by the month for as long.
export const PRO_PERIODS: { id: BillingInterval; months?: number }[] = [
  { id: "2week" },
  { id: "month" },
  { id: "3month", months: 3 },
];

// Someone who signs in to buy comes back with ?pro=<period> (read by the sheet's host).
export const PRO_PARAM = "pro";

const dollars = (n: number) => `$${n.toFixed(2).replace(".00", "")}`;

// Where a person lands after sign-in or checkout: this same page, with its search and open job.
function here(period?: BillingInterval): string {
  const url = new URL(window.location.href);
  if (period) url.searchParams.set(PRO_PARAM, period);
  return `${url.pathname}${url.search}`;
}

export function useGetPro(start: BillingInterval) {
  const router = useRouter();
  const linkTo = useBoardHref();
  const { me, user, loading } = useMe();
  const { go, pending } = useBillingRedirect("checkout");
  const [picked, pick] = useState<BillingInterval>(start);
  const busy = useRef(false);
  const offered = me?.billing.offer.pro;
  const periods = PRO_PERIODS.filter((p) => !offered || offered.includes(p.id));
  const chosen = periods.find((p) => p.id === picked) ?? periods[0] ?? PRO_PERIODS[1]!;

  // Signed out: sign in first. On Free: straight to checkout.
  const buy = useCallback(
    async (period: BillingInterval) => {
      if (busy.current) return;
      busy.current = true;
      pick(period);
      try {
        // A press before the page knows who is signed in waits for the answer.
        if (meSnapshot().status !== "ready") await refreshMe();
        const now = meSnapshot().me;
        if (!now?.user) {
          router.push(linkTo(BOARD_PATHS.signIn, false, { next: here(period) }));
        } else if (now.user.plan === "free" && now.billing.mode !== "disabled") {
          await go("pro", period, here());
        }
      } finally {
        busy.current = false;
      }
    },
    [go, linkTo, router],
  );

  return {
    periods,
    chosen: chosen.id,
    pick,
    buy,
    pending,
    closed: me?.billing.mode === "disabled",
    who: loading ? "loading" : !user ? "out" : user.plan === "free" ? "free" : "pro",
  } as const;
}

export function ProPanel({
  pro: { periods, chosen, pick, buy, pending, closed, who },
  label,
  fine,
  plain = false,
}: {
  pro: ReturnType<typeof useGetPro>;
  label: string;
  fine: string;
  // In the sheet: no coloured panel and no second price above the rows.
  plain?: boolean;
}) {
  const { pro: t, nav } = useMessages("boardFrame");
  return (
    <div className={plain ? s.proPlain : s.proPanel}>
      {plain ? null : (
        <div className={s.proTop}>
          <h2>Pro</h2>
          <p className={s.planPrice} aria-live="polite">
            <b>${PRICES_USD.pro[chosen]}</b> {t.per[chosen]}
          </p>
        </div>
      )}
      {who === "pro" ? (
        <>
          <p className={s.proNote}>{t.already}</p>
          <Link className={cn(s.btn, s.big, s.wide, s.proGo)} href={APP_PATHS.account}>
            {nav.accountBilling}
          </Link>
        </>
      ) : (
        <>
          <fieldset className={s.proPick}>
            <legend>{t.howLong}</legend>
            {periods.map(({ id, months }) => {
              const price = PRICES_USD.pro[id];
              const saved = months ? PRICES_USD.pro.month * months - price : 0;
              return (
                <label key={id} className={s.proOpt}>
                  <input
                    type="radio"
                    name="pro-length"
                    value={id}
                    checked={chosen === id}
                    onChange={() => pick(id)}
                  />
                  <span>
                    <b>
                      {t.period[id]}
                      {id === DEFAULT_INTERVAL ? (
                        <span className={s.proTag}>{t.suggested}</span>
                      ) : saved > 0 ? (
                        <span className={cn(s.proTag, s.proTagSave)}>
                          {fmt(t.save, { amount: dollars(saved) })}
                        </span>
                      ) : null}
                    </b>
                    <small>{fmt(t.perWeek, { price: dollars(perWeekUsd("pro", id)) })}</small>
                  </span>
                  <b className={s.proPrice}>${price}</b>
                </label>
              );
            })}
          </fieldset>
          {closed ? (
            <p className={s.proNote}>{t.closed}</p>
          ) : (
            <>
              <button
                type="button"
                className={cn(s.btn, s.big, s.wide, s.proGo)}
                disabled={pending}
                onClick={() => void buy(chosen)}
              >
                {pending ? t.opening : label}
              </button>
              <p className={s.proFine}>{fine}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
