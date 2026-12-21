"use client";

// How long Pro runs and the button that buys it: one panel, on the Pricing page and in the Get Pro sheet.
import { IntentLink } from "@/components/site/intent-link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useBillingRedirect } from "@/features/account/components/upgrade/use-billing-redirect";
import { meSnapshot, refreshMe, useMe } from "@/features/account/components/use-me";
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
import { perWeekUsd } from "@/features/billing/lib/prices";
import { APP_PATHS, BOARD_PATHS, useBoardHref } from "../ui/links";
import { closeProSheet, PRO_PARAM, PRO_PERIODS } from "./pro-sheet";
import { CloseIcon } from "../ui/sheet";
import { ToolDrawing } from "../tools/tool-drawing";
import type { TOOL_SETS } from "../tools/tool-sets";
import { btn } from "../ui/ui";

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
          router.push(linkTo(BOARD_PATHS.signIn, { next: here(period) }));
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
    <div
      className={
        plain
          ? "b-pro-plain"
          : "flex flex-col rounded-[20px] bg-[#e0e3fd] px-6 pt-6.5 pb-5.5 max-[761px]:px-4.5 max-[761px]:pt-5.5 max-[761px]:pb-5"
      }
    >
      {plain ? null : (
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-title text-[30px] leading-[1.15] font-normal">Pro</h2>
          <p className="text-[15px] text-[#3d4468]" aria-live="polite">
            <b className="mr-1 text-[42px] leading-[1.1] font-medium tracking-[-0.035em] text-neutral-950 tabular-nums">
              ${PRICES_USD.pro[chosen]}
            </b>{" "}
            {t.per[chosen]}
          </p>
        </div>
      )}
      {who === "pro" ? (
        <>
          <p className="mt-4 mb-0.5 text-[15px] leading-[1.45]">{t.already}</p>
          <IntentLink
            className={btn(
              "pen",
              "lg",
              "mt-3.5 w-full in-[.b-pro-plain]:bg-neutral-950 in-[.b-pro-plain]:text-[15px] in-[.b-pro-plain]:hover:bg-[#2a2a2e]",
            )}
            href={APP_PATHS.account}
          >
            {nav.accountBilling}
          </IntentLink>
        </>
      ) : (
        <>
          <fieldset className="mt-4.5 grid gap-2 in-[.b-pro-plain]:mt-5">
            <legend className="mb-2.5 text-[15px] font-semibold in-[.b-pro-plain]:text-[14px]">
              {t.howLong}
            </legend>
            {periods.map(({ id, months }) => {
              const price = PRICES_USD.pro[id];
              const saved = months ? PRICES_USD.pro.month * months - price : 0;
              return (
                <label
                  key={id}
                  className="flex min-h-15.5 cursor-pointer items-center gap-3 rounded-[14px] bg-white px-4 py-2.5 hover:shadow-[inset_0_0_0_1px_#aab3ea] in-[.b-pro-plain]:min-h-14 in-[.b-pro-plain]:px-3.5 in-[.b-pro-plain]:py-1.75 in-[.b-pro-plain]:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] in-[.b-pro-plain]:hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-paint-iris)_40%,#fff)] [&:has(input:checked)]:shadow-[inset_0_0_0_2px_var(--color-pen-600)] [&:has(input:focus-visible)]:outline-2 [&:has(input:focus-visible)]:outline-offset-2 [&:has(input:focus-visible)]:outline-pen-500 [.b-pro-plain_&]:[&:has(input:checked)]:bg-[color-mix(in_srgb,var(--color-paint-iris-soft)_45%,#fff)] [.b-pro-plain_&]:[&:has(input:checked)]:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-paint-iris)_55%,#fff)]"
                >
                  <input
                    className="size-4.5 flex-none [accent-color:var(--color-pen-600)] outline-none in-[.b-pro-plain]:size-4 in-[.b-pro-plain]:[accent-color:var(--color-paint-iris)]"
                    type="radio"
                    name="pro-length"
                    value={id}
                    checked={chosen === id}
                    onChange={() => pick(id)}
                  />
                  <span className="mr-auto flex flex-col gap-px">
                    <b className="text-[15px] font-semibold in-[.b-pro-plain]:text-[14px] in-[.b-pro-plain]:font-medium">
                      {t.period[id]}
                      {id === DEFAULT_INTERVAL ? (
                        <span className="ml-2 rounded-full bg-pen-50 px-1.75 py-px text-[12px] font-medium tracking-normal text-pen-700 in-[.b-pro-plain]:bg-paint-iris-soft in-[.b-pro-plain]:text-paint-iris-ink">
                          {t.suggested}
                        </span>
                      ) : saved > 0 ? (
                        <span className="ml-2 rounded-full bg-paint-iris-soft px-1.75 py-px text-[12px] font-medium tracking-normal text-paint-iris-ink in-[.b-pro-plain]:bg-paint-iris-soft in-[.b-pro-plain]:text-paint-iris-ink">
                          {fmt(t.save, { amount: dollars(saved) })}
                        </span>
                      ) : null}
                    </b>
                    <small className="text-[13px] text-neutral-600">
                      {fmt(t.perWeek, { price: dollars(perWeekUsd("pro", id)) })}
                    </small>
                  </span>
                  <b className="text-[20px] font-semibold tabular-nums in-[.b-pro-plain]:text-[16px] in-[.b-pro-plain]:font-semibold">
                    ${price}
                  </b>
                </label>
              );
            })}
          </fieldset>
          {closed ? (
            <p className="mt-4 mb-0.5 text-[15px] leading-[1.45]">{t.closed}</p>
          ) : (
            <>
              <button
                type="button"
                className={btn(
                  "pen",
                  "lg",
                  "mt-3.5 w-full in-[.b-pro-plain]:bg-neutral-950 in-[.b-pro-plain]:text-[15px] in-[.b-pro-plain]:hover:bg-[#2a2a2e]",
                )}
                disabled={pending}
                onClick={() => void buy(chosen)}
              >
                {pending ? t.opening : label}
              </button>
              <p className="mt-2.5 text-center text-[13px] leading-[1.45] text-balance text-[#3d4468] in-[.b-pro-plain]:text-neutral-600">
                {fine}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

type ProArt = (typeof TOOL_SETS)["pro"][number];
// Each with its pen drawing (scripts/assets/drawings/tool-sets.mjs). The first is why most people pay, so it leads.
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

// The Get Pro sheet's inside: why, how long, and what Pro adds.
export function ProOffer({ reason, start }: { reason: string | null; start: BillingInterval }) {
  const { pro: t, close } = useMessages("boardFrame");
  const pro = useGetPro(start);
  const out = pro.who === "out";
  return (
    <div className="h-full overflow-y-auto overscroll-contain p-6">
      <div className="flex items-start gap-3">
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
      <div className="mt-5 border-t border-rule pt-4.5 [&_h3]:mx-0 [&_h3]:mt-0 [&_h3]:mb-2.5 [&_h3]:text-[14px] [&_h3]:leading-[1.45] [&_h3]:font-semibold">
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
