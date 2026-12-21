"use client";

// The one Get Pro sheet: every lock on the board opens it in place with openProSheet(). SiteNav mounts the host,
// so any page with the nav has it.
import { useEffect, useSyncExternalStore } from "react";
import { useMe } from "@/components/account/use-me";
import { DEFAULT_INTERVAL, FREE_JOB_MATCHES, PLANS, type BillingInterval } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { PRO_PARAM, PRO_PERIODS, ProPanel, useGetPro } from "./pro-panel";
import { CloseIcon, Sheet } from "./sheet";
import { ToolDrawing } from "./tool-drawing";
import type { TOOL_SETS } from "./tool-sets";

// The period PRO_FROM_USD buys: a button that names that price opens the sheet on it.
export const PRO_FROM_PERIOD: BillingInterval = "week";

type ProArt = (typeof TOOL_SETS)["pro"][number];
// Each with its pen drawing (scripts/drawings/tool-sets.mjs). The first is why most people pay, so it leads.
const getsOf = (t: Messages["boardFrame"]["pro"]): { art: ProArt; line: string }[] => [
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
    <Sheet
      open={!!current}
      onClose={closeProSheet}
      label={t.title}
      className="inset-y-3 right-3 left-auto h-[calc(100dvh_-_24px)] w-102 overflow-hidden rounded-[24px] max-sm:inset-0 max-sm:h-dvh max-sm:w-[100vw] max-sm:rounded-none [&::backdrop]:bg-[rgb(228_229_238/0.62)] [&::backdrop]:[backdrop-filter:blur(6px)]"
    >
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
    <div className="h-full overflow-y-auto overscroll-contain p-6">
      <div className="b-pro-head flex items-start gap-3">
        <h2 className="mr-auto font-title text-[21px] leading-[1.3] font-normal text-balance">
          {reason ?? t.why}
        </h2>
        <button
          type="button"
          className="-mt-1.25 -mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-neutral-600 hover:bg-[#eef0f7]"
          onClick={closeProSheet}
          aria-label={close}
        >
          <CloseIcon />
        </button>
      </div>
      <ProPanel
        plain
        pro={pro}
        label={out ? t.signIn : fmt(t.get, { period: t.period[pro.chosen] })}
        fine={out ? `${t.comeBack} ${t.renews[pro.chosen]}` : t.renews[pro.chosen]}
      />
      <div className="b-pro-more mt-5 border-t border-rule pt-4.5 [&_h3]:mx-0 [&_h3]:mt-0 [&_h3]:mb-2.5 [&_h3]:text-[14px] [&_h3]:leading-[1.45] [&_h3]:font-semibold">
        <h3>{t.adds}</h3>
        <ul className="grid gap-2.5 [&_li]:grid [&_li]:grid-cols-[auto_minmax(0,1fr)] [&_li]:items-center [&_li]:gap-3 [&_li]:text-[14px] [&_li]:leading-[1.45] [&_li]:text-pretty [&_li]:text-neutral-600 [&_li>span:first-child]:mx-[2.5px] [&_li>span:first-child]:w-7.25">
          {getsOf(t).map(({ art, line }) => (
            <li key={art}>
              <ToolDrawing set="pro" art={art} />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
