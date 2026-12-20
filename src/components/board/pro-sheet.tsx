"use client";

// The one Get Pro sheet: every lock on the board opens it in place with openProSheet(). SiteNav mounts the host,
// so any page with the nav has it.
import { useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/components/account/use-me";
import { DEFAULT_INTERVAL, FREE_JOB_MATCHES, PLANS, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import s from "./board.module.css";
import { PRO_PARAM, PRO_PERIODS, ProPanel, useGetPro } from "./pro-panel";
import { CloseIcon, Sheet } from "./sheet";

// The period PRO_FROM_USD buys: a button that names that price opens the sheet on it.
export const PRO_FROM_PERIOD: BillingInterval = "2week";

// Each with its pen drawing (public/board/tools). The first is why most people pay, so it leads.
const getsOf = (t: Messages["boardFrame"]["pro"]): { art: string; line: string }[] => [
  { art: "who-is-hiring", line: t.get4 },
  { art: "job-match", line: fmt(t.get1, { count: FREE_JOB_MATCHES }) },
  {
    art: "resume-builder",
    line: fmt(t.get2, { resumes: PLANS.pro.limits.tailor, letters: PLANS.pro.limits.letter }),
  },
  { art: "extension", line: t.get3 },
  { art: "application-tracker", line: t.get5 },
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
    <Sheet open={!!current} onClose={closeProSheet} label={t.title} className={s.proSheet}>
      {current ? (
        <ProOffer key={current.interval} reason={current.reason} start={current.interval} />
      ) : null}
    </Sheet>
  );
}

// Exported for its test.
export function ProOffer({ reason, start }: { reason: string | null; start: BillingInterval }) {
  const { pro: t, close } = useMessages("boardFrame");
  const pro = useGetPro(start);
  const out = pro.who === "out";
  return (
    <div className={s.proIn}>
      <div className={s.proHead}>
        <h2>{reason ?? t.why}</h2>
        <button type="button" className={s.x} onClick={closeProSheet} aria-label={close}>
          <CloseIcon />
        </button>
      </div>
      <ProPanel
        plain
        pro={pro}
        label={out ? t.signIn : fmt(t.get, { period: t.period[pro.chosen] })}
        fine={out ? `${t.comeBack} ${t.renews[pro.chosen]}` : t.renews[pro.chosen]}
      />
      <div className={s.proMore}>
        <h3>{t.adds}</h3>
        <ul className={s.proGets}>
          {getsOf(t).map(({ art, line }) => (
            <li key={art}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/board/tools/${art}.webp`} alt="" width={34} height={34} />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
