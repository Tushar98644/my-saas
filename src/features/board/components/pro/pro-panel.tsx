"use client";

// How long Pro runs and the button that buys it: one panel, on the Pricing page and in the Get Pro sheet.
import { IntentLink } from "@/components/site/intent-link";
import { MERCHANT } from "@/components/marketing/merchant";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useBillingRedirect } from "@/features/account/components/upgrade/use-billing-redirect";
import { meSnapshot, refreshMe, useMe } from "@/features/account/components/use-me";
import {
  DEFAULT_INTERVAL,
  FIRST_MONTH,
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  PLANS,
  PRICES_USD,
  RESUME_LIMITS,
  type BillingInterval,
} from "@/config/plans";
import { dollars } from "@/config/offer";
import { FREE_PAGES } from "@/features/board/lib/page-door";
import { useFirstMonth } from "@/features/billing/components/first-month";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { perDayUsd } from "@/features/billing/lib/prices";
import { cn } from "@/lib/utils";
import { APP_PATHS, BOARD_PATHS, useBoardHref } from "../ui/links";
import { closeProSheet, PRO_FIRST, PRO_PARAM, PRO_PERIODS } from "./pro-sheet";
import { Check } from "../ui/check";
import { CloseIcon } from "../ui/sheet";
import { ToolDrawing } from "../tools/tool-drawing";
import type { TOOL_SETS } from "../tools/tool-sets";
import { btn } from "../ui/ui";

// Where a person lands after sign-in or checkout: this same page, with its search and open job.
function here(back?: BillingInterval | typeof PRO_FIRST): string {
  const url = new URL(window.location.href);
  if (back) url.searchParams.set(PRO_PARAM, back);
  return `${url.pathname}${url.search}`;
}

// promo: a ?code= offer is on the page, which the checkout takes off instead of the first-month price.
export function useGetPro(start: BillingInterval, promo = false) {
  const router = useRouter();
  const linkTo = useBoardHref();
  const { me, user, loading } = useMe();
  const { go, pending } = useBillingRedirect("checkout");
  const [picked, pick] = useState<BillingInterval>(start);
  const first = useFirstMonth() && !promo;
  const busy = useRef(false);
  const offered = me?.billing.offer.pro;
  const periods = PRO_PERIODS.filter((p) => !offered || offered.includes(p.id));
  const chosen = periods.find((p) => p.id === picked) ?? periods[0] ?? PRO_PERIODS[1]!;

  // Signed out: sign in first. On Free: straight to checkout, at the first-month price when that is what was shown.
  const buy = useCallback(
    async (period: BillingInterval, shown = first) => {
      if (busy.current) return;
      busy.current = true;
      pick(period);
      const firstMonth = shown && period === "month";
      try {
        // A press before the page knows who is signed in waits for the answer.
        if (meSnapshot().status !== "ready") await refreshMe();
        const now = meSnapshot().me;
        if (!now?.user) {
          const next = here(firstMonth ? PRO_FIRST : period);
          router.push(linkTo(BOARD_PATHS.signIn, { next }));
        } else if (now.user.plan === "free" && now.billing.mode !== "disabled") {
          await go("pro", period, here(), firstMonth);
        }
      } finally {
        busy.current = false;
      }
    },
    [first, go, linkTo, router],
  );

  return {
    start,
    first,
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
  pro: { start, first, periods, chosen, pick, buy, pending, closed, who },
  note,
  plain = false,
}: {
  pro: ReturnType<typeof useGetPro>;
  // One more fact after the line on renewing.
  note?: string;
  // In the sheet: no coloured panel and no second price above the rows.
  plain?: boolean;
}) {
  const { pro: t, nav } = useMessages("boardFrame");
  const nowUsd = (id: BillingInterval) =>
    first && id === "month" ? FIRST_MONTH.priceUsd : PRICES_USD.pro[id];
  const intro = first && chosen === "month";
  const price = dollars(PRICES_USD.pro[chosen]);
  const renews = intro
    ? fmt(t.first.renews, { first: dollars(FIRST_MONTH.priceUsd), price })
    : fmt(t.renews[chosen], { price });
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
          <p className="text-right text-[15px] text-[#3d4468]" aria-live="polite">
            <b className="mr-1 text-[42px] leading-[1.1] font-medium tracking-[-0.035em] text-neutral-950 tabular-nums">
              {dollars(nowUsd(chosen))}
            </b>{" "}
            {intro ? t.first.per : t.per[chosen]}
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
              const usd = nowUsd(id);
              // Against paying by the month for as long, a cheaper first month included.
              const monthly = nowUsd("month") + PRICES_USD.pro.month * ((months ?? 1) - 1);
              const saved = months ? monthly - usd : 0;
              const isFirst = first && id === "month";
              const tag = isFirst
                ? t.first.tag
                : saved > 0
                  ? fmt(t.save, { amount: dollars(saved) })
                  : // Only where the panel opens on it: one length is put forward, never two.
                    id === DEFAULT_INTERVAL && start === id
                    ? t.popular
                    : null;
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
                      {tag ? (
                        <span className="ml-2 rounded-full bg-paint-iris-soft px-1.75 py-px text-[12px] font-medium tracking-normal text-paint-iris-ink">
                          {tag}
                        </span>
                      ) : null}
                    </b>
                    <small className="text-[13px] text-neutral-600">
                      {isFirst
                        ? fmt(t.first.then, { price: dollars(PRICES_USD.pro.month) })
                        : fmt(t.perDay, { price: dollars(perDayUsd("pro", id)) })}
                    </small>
                  </span>
                  <b className="text-[20px] font-semibold tabular-nums in-[.b-pro-plain]:text-[16px] in-[.b-pro-plain]:font-semibold">
                    {dollars(usd)}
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
                {pending ? t.opening : fmt(t.get, { price: dollars(nowUsd(chosen)) })}
              </button>
              <p className="mt-2.5 text-center text-[13px] leading-[1.45] text-balance text-[#3d4468] in-[.b-pro-plain]:text-neutral-600">
                {renews}
                {note ? ` ${note}` : null}
              </p>
              <ul className="mt-4 grid gap-1.75 border-t border-[#c9cdf3] pt-4 text-[13.5px] leading-[1.45] in-[.b-pro-plain]:border-rule [&_li]:grid [&_li]:grid-cols-[15px_minmax(0,1fr)] [&_li]:gap-2.25 [&_svg]:mt-[2.5px] [&_svg]:text-pen-600">
                {who === "out" ? <Safe line={t.comeBack} /> : null}
                <Safe line={t.safe.cancel} />
                <Safe line={fmt(t.safe.card, { merchant: MERCHANT.name })} />
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Safe({ line }: { line: string }) {
  return (
    <li>
      <Check />
      <span>{line}</span>
    </li>
  );
}

type Gets = Messages["boardFrame"]["pro"]["gets"];
type Get = { art: (typeof TOOL_SETS)["pro"][number]; id: keyof Gets };
// Each with its pen drawing (scripts/assets/drawings/tool-sets.mjs). The first is why people pay, so it leads.
const SHORT: readonly Get[] = [
  { art: "who-is-hiring", id: "links" },
  { art: "job-match", id: "fit" },
  { art: "resume-builder", id: "tailor" },
  { art: "extension", id: "forms" },
  { art: "application-tracker", id: "pages" },
];
const ALL: readonly Get[] = [
  ...SHORT.slice(0, 3),
  { art: "interview-emails", id: "letters" },
  ...SHORT.slice(3),
  { art: "resume-templates", id: "formats" },
];

const PRO_LIMITS = PLANS.pro.limits;
const FREE_LIMITS = PLANS.free.limits;
// The numbers in each line, on Pro and on Free.
const NUMBERS: { [Id in keyof Gets]?: Record<"pro" | "free", Record<string, number>> } = {
  fit: { pro: {}, free: { count: FREE_JOB_MATCHES } },
  tailor: { pro: { count: PRO_LIMITS.tailor }, free: { count: FREE_LIMITS.tailor } },
  letters: { pro: { count: PRO_LIMITS.letter }, free: {} },
  pages: { pro: {}, free: { count: FREE_PAGES } },
  formats: {
    pro: { formats: TEMPLATE_IDS.length, resumes: RESUME_LIMITS.pro },
    free: { formats: FREE_TEMPLATES.length },
  },
};

// What Pro opens, and with each line what Free has of it: beside it on a wide Pricing page, else under it.
export function ProGets({ all = false }: { all?: boolean }) {
  const { gets } = useMessages("boardFrame").pro;
  return (
    <ul
      className={cn(
        "grid [&_li]:grid [&_li]:grid-cols-[auto_minmax(0,1fr)] [&_li]:items-center [&_li]:text-pretty [&_small]:block [&_small]:text-[13px] [&_small]:leading-[1.45] [&_small]:font-normal [&_small]:text-neutral-600",
        all
          ? "h-full content-between gap-4 [&_li]:gap-3.5 [&_li]:text-[15px] [&_li]:leading-[1.45] [&_li:first-child]:text-[17px] [&_li:first-child]:font-medium [&_li>span:first-child]:mx-[3.5px] [&_li>span:first-child]:w-11.25 min-[1062px]:[&_li>span:last-child]:flex min-[1062px]:[&_li>span:last-child]:items-baseline min-[1062px]:[&_li>span:last-child]:justify-between min-[1062px]:[&_li>span:last-child]:gap-6 min-[1062px]:[&_small]:w-44 min-[1062px]:[&_small]:flex-none min-[1062px]:[&_small]:text-[14px]"
          : "gap-2.75 [&_li]:gap-3 [&_li]:text-[14px] [&_li]:leading-[1.4] [&_li>span:first-child]:mx-[2.5px] [&_li>span:first-child]:w-7.25",
      )}
    >
      {(all ? ALL : SHORT).map(({ art, id }) => (
        <li key={id}>
          <ToolDrawing set="pro" art={art} />
          <span>
            {fmt(gets[id].pro, NUMBERS[id]?.pro ?? {})}
            <small>{fmt(gets[id].free, NUMBERS[id]?.free ?? {})}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

// The Get Pro sheet's inside: what it opens here, how long, and what else Pro opens.
export function ProOffer({ reason, start }: { reason: string | null; start: BillingInterval }) {
  const { pro: t, close } = useMessages("boardFrame");
  const pro = useGetPro(start);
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
      <ProPanel plain pro={pro} />
      <div className="mt-5 border-t border-rule pt-4.5">
        <h3 className="mb-3 text-[14px] leading-[1.45] font-semibold">{t.adds}</h3>
        <ProGets />
      </div>
    </div>
  );
}
