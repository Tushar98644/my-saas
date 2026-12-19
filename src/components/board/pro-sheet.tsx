"use client";

// The one Get Pro sheet: every lock on the board opens it in place with openProSheet(). SiteNav mounts the host,
// so any page with the nav has it.
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useBillingRedirect } from "@/components/account/use-billing-redirect";
import { useMe } from "@/components/account/use-me";
import {
  DEFAULT_INTERVAL,
  FREE_JOB_MATCHES,
  PLANS,
  PRICES_USD,
  type BillingInterval,
} from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import { CloseIcon, Sheet } from "./sheet";

// Someone who signs in to buy comes back with ?pro=<period>: the sheet opens on it again, once.
const PRO_PARAM = "pro";
// The period PRO_FROM_USD buys: a button that names that price opens the sheet on it.
export const PRO_FROM_PERIOD: BillingInterval = "2week";

export const PRO_PERIODS: { id: BillingInterval; name: string; weeks: number; billed: string }[] = [
  { id: "2week", name: "2 weeks", weeks: 2, billed: "every 2 weeks" },
  { id: "month", name: "1 month", weeks: 52 / 12, billed: "every month" },
  { id: "3month", name: "3 months", weeks: 13, billed: "every 3 months" },
];

export const perWeek = (period: (typeof PRO_PERIODS)[number]) =>
  (PRICES_USD.pro[period.id] / period.weeks).toFixed(2);

const getsOf = (t: Messages["boardFrame"]["pro"]) => [
  fmt(t.get1, { count: FREE_JOB_MATCHES }),
  fmt(t.get2, { resumes: PLANS.pro.limits.tailor, letters: PLANS.pro.limits.letter }),
  t.get3,
  t.get4,
  t.get5,
];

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

// reason: one short sentence on what was locked ("The apply link is on Pro."), shown first in the sheet.
export function openProSheet(reason?: string, interval: BillingInterval = DEFAULT_INTERVAL) {
  show({ reason: reason ?? null, interval });
}
export function closeProSheet() {
  show(null);
}

// Where a person lands after sign-in or checkout: this same page, with its search and open job.
function here(reopen: BillingInterval | null): string {
  const url = new URL(window.location.href);
  if (reopen) url.searchParams.set(PRO_PARAM, reopen);
  return `${url.pathname}${url.search}`;
}

export function ProSheetHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => ask,
    () => null,
  );
  const t = useMessages("boardFrame").pro;
  const { user, loading } = useMe();

  useEffect(() => {
    if (loading) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has(PRO_PARAM)) return;
    const period = PRO_PERIODS.find((p) => p.id === url.searchParams.get(PRO_PARAM))?.id;
    url.searchParams.delete(PRO_PARAM);
    window.history.replaceState(window.history.state, "", url);
    if (user?.plan === "free") openProSheet(undefined, period);
  }, [loading, user]);

  // Moving to another page closes it.
  useEffect(() => closeProSheet, []);

  return (
    <Sheet open={!!current} onClose={closeProSheet} label={t.title}>
      {current ? (
        <ProOffer
          key={current.interval}
          reason={current.reason}
          start={current.interval}
          who={loading ? "loading" : !user ? "out" : user.plan === "free" ? "free" : "pro"}
        />
      ) : null}
    </Sheet>
  );
}

// Exported for its test.
export function ProOffer({
  reason,
  start,
  who,
}: {
  reason: string | null;
  start: BillingInterval;
  who: "loading" | "out" | "free" | "pro";
}) {
  const words = useMessages("boardFrame");
  const t = words.pro;
  const router = useRouter();
  const linkTo = useBoardHref();
  const { me } = useMe();
  const { go, pending } = useBillingRedirect("checkout");
  const offered = me?.billing.offer.pro;
  const periods = PRO_PERIODS.filter((p) => !offered || offered.includes(p.id));
  const [picked, setPicked] = useState<BillingInterval>(start);
  const chosen = periods.find((p) => p.id === picked) ?? periods[0];
  const closed = me?.billing.mode === "disabled";

  return (
    <div className={s.sheetIn}>
      <div className={s.sheetH}>
        <h2>{t.title}</h2>
        <button type="button" className={s.x} onClick={closeProSheet} aria-label={words.close}>
          <CloseIcon />
        </button>
      </div>
      {who === "pro" ? (
        <div className={s.sheetBody}>
          <p className={s.proWhy}>{t.already}</p>
        </div>
      ) : (
        <>
          <div className={s.sheetBody}>
            <p className={s.proWhy}>{reason ?? t.why}</p>
            <ul className={s.proGets}>
              {getsOf(t).map((line) => (
                <li key={line}>
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
                    <path
                      d="m3.5 8.5 3 3 6-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {line}
                </li>
              ))}
            </ul>
            <fieldset className={s.proPick}>
              <legend>{t.howLong}</legend>
              {periods.map((p) => (
                <label key={p.id} className={s.proOpt}>
                  <input
                    type="radio"
                    name="pro-period"
                    value={p.id}
                    checked={chosen?.id === p.id}
                    onChange={() => setPicked(p.id)}
                  />
                  <span>
                    <b>{t.period[p.id]}</b>
                    <small>{fmt(t.perWeek, { price: `$${perWeek(p)}` })}</small>
                  </span>
                  <b className={s.proPrice}>${PRICES_USD.pro[p.id]}</b>
                </label>
              ))}
            </fieldset>
          </div>
          <div className={s.sheetFoot}>
            {closed ? (
              <p className={s.proFine}>{t.closed}</p>
            ) : who === "out" ? (
              <button
                type="button"
                className={cn(s.btn, s.fern, s.big, s.wide)}
                onClick={() =>
                  router.push(
                    linkTo(BOARD_PATHS.signIn, false, { next: here(chosen?.id ?? start) }),
                  )
                }
              >
                {t.signIn}
              </button>
            ) : (
              <button
                type="button"
                className={cn(s.btn, s.fern, s.big, s.wide)}
                disabled={pending || who === "loading" || !chosen}
                onClick={() => chosen && void go("pro", chosen.id, here(null))}
              >
                {pending || !chosen
                  ? t.opening
                  : fmt(t.go, { price: `$${PRICES_USD.pro[chosen.id]}` })}
              </button>
            )}
            {chosen && !closed ? (
              <p className={s.proFine}>
                {who === "out" ? `${t.comeBack} ` : ""}
                {t.renews[chosen.id]}
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
