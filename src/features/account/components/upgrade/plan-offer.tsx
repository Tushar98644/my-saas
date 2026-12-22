"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_INTERVAL,
  FIRST_MONTH,
  PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type Feature,
  type PaidPlanId,
} from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { perWeekUsd, threeMonthSavingsUsd } from "@/features/billing/lib/prices";
import { planPriceIn, trialPriceIn, usdIn } from "./local-prices";
import type { OfferCard } from "./upgrade-offer";

const TITLE = "mb-2.5 text-[14px] leading-[20px] font-semibold text-ink";

export type PlanOfferProps = {
  cards: readonly OfferCard[];
  intervals: readonly BillingInterval[];
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  onChoose?: (card: OfferCard) => void;
  focusPlan?: PaidPlanId | null;
  pendingPlan?: PaidPlanId | null;
  disabled?: boolean;
  // What the person was doing when it opened: its monthly number leads the list.
  feature?: Feature;
  // The month is shown at the first-month price (FIRST_MONTH).
  first?: boolean;
};

// What the plan gives, how long to take it for, and the one button that buys it.
export function PlanOffer({
  cards,
  intervals,
  interval,
  onIntervalChange,
  onChoose,
  focusPlan,
  pendingPlan = null,
  disabled = false,
  feature,
  first = false,
}: PlanOfferProps) {
  const t = useMessages("upgrade").offer;
  const format = useFormat();
  const name = useId();
  const open = cards.filter((card) => !card.current);
  const card = open.find((one) => one.plan === focusPlan) ?? open[0];
  if (!card) return null;

  const { plan, trial } = card;
  const pending = pendingPlan === plan;
  const firstPrice = usdIn(format, FIRST_MONTH.priceUsd);
  const points: string[] = [
    t.proPoints.jobs,
    t.proPoints.tailor,
    t.proPoints.apply,
    t.proPoints.links,
  ];
  if (feature) {
    const limits = trial ? PRO_TRIAL.limits : PLANS[plan].limits;
    points.splice(
      feature === "tailor" || feature === "letter" ? 1 : 0,
      1,
      fmt(t.highlight[trial ? "trial" : "month"], {
        count: format.number(limits[feature]),
        label: t.labels[feature],
      }),
    );
  }

  return (
    <div className="grid gap-5.5 [--iris-ink:var(--paint-iris-ink,#463a9c)] [--iris-soft:var(--paint-iris-soft,#e7e3fb)] [--iris:var(--paint-iris,#7264d8)] max-sm:gap-4.5">
      <div>
        <h3 className={TITLE}>{fmt(t.gets, { plan: PLANS[plan].name })}</h3>
        <ul role="list" className="grid grid-cols-2 gap-x-6 gap-y-2 max-sm:grid-cols-1">
          {points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2 text-[14px] leading-[20px] text-pretty text-muted"
            >
              <Check aria-hidden className="mt-0.5 size-4 flex-none text-(--iris)" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
      <fieldset className="grid min-w-0 auto-cols-fr grid-flow-col gap-2.5 max-sm:grid-flow-row max-sm:gap-2">
        {intervals.length > 1 ? <legend className={TITLE}>{t.howLong}</legend> : null}
        {intervals.map((value) => {
          // Against 3 months paid by the month, a cheaper first one included.
          const less = first ? PLANS[plan].priceUsd - FIRST_MONTH.priceUsd : 0;
          const saved = value === "3month" ? threeMonthSavingsUsd(plan) - less : 0;
          const popular = value === DEFAULT_INTERVAL && intervals.length > 1;
          const isFirst = first && value === "month";
          const tag = isFirst
            ? t.first.tag
            : saved > 0
              ? fmt(t.save, { amount: usdIn(format, saved) })
              : popular && t.popular;
          return (
            <label
              key={value}
              className="relative flex cursor-pointer flex-col gap-0.5 rounded-[14px] border border-border bg-white px-3.5 py-3 transition-[background-color,border-color] ease-[ease] hover:border-[color-mix(in_srgb,var(--iris)_40%,#fff)] has-checked:border-[color-mix(in_srgb,var(--iris)_55%,#fff)] has-checked:bg-[color-mix(in_srgb,var(--iris-soft)_45%,#fff)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-2 max-sm:py-2.25 max-sm:pl-10.5"
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={value === interval}
                onChange={() => onIntervalChange(value)}
                className="absolute top-3.5 right-3.5 size-4 accent-(--iris) outline-none max-sm:top-[calc(50%-8px)] max-sm:right-auto max-sm:left-3.5"
              />
              <span className="pr-6 text-[14px] leading-[20px] font-medium text-ink max-sm:pr-0">
                {t.intervals[value]}
              </span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 max-sm:contents">
                <b className="text-[20px] leading-[28px] font-semibold tracking-[-0.02em] text-ink tabular-nums max-sm:text-[17px] max-sm:[grid-area:1/3/span_2]">
                  {isFirst ? firstPrice : planPriceIn(format, plan, value)}
                </b>
                {tag ? (
                  <span className="rounded-full bg-(--iris-soft) px-2 text-[12px] leading-[20px] font-medium whitespace-nowrap text-(--iris-ink) max-sm:justify-self-start max-sm:[grid-area:1/2]">
                    {tag}
                  </span>
                ) : null}
              </span>
              <span className="text-[13px] leading-[18px] text-muted max-sm:[grid-area:2/1/auto/span_2]">
                {isFirst
                  ? fmt(t.first.then, { price: planPriceIn(format, plan, value) })
                  : fmt(t.perWeek, { price: usdIn(format, perWeekUsd(plan, value)) })}
              </span>
            </label>
          );
        })}
      </fieldset>
      {onChoose ? (
        <div>
          <Button
            className="w-full"
            loading={pending}
            disabled={disabled || (pendingPlan !== null && !pending)}
            onClick={() => onChoose(card)}
            autoFocus
            data-autofocus
          >
            {trial
              ? fmt(t.tryPlan, {
                  plan: PLANS[PRO_TRIAL.plan].name,
                  price: trialPriceIn(format),
                  days: PRO_TRIAL.days,
                })
              : fmt(card.endsTrial ? t.startNow : t.upgradeTo, { plan: PLANS[plan].name })}
          </Button>
          {/* Said where people decide, not only in the FAQ. */}
          <p className="mt-2.5 text-center text-[13px] leading-[18px] text-balance text-muted">
            {card.endsTrial
              ? fmt(t.endsTrial, {
                  trialPlan: PLANS[PRO_TRIAL.plan].name,
                  plan: PLANS[plan].name,
                  priceLabel: `${planPriceIn(format, plan, card.interval)}${t.per[card.interval]}`,
                })
              : trial
                ? `${fmt(t.trialThen, {
                    planPrice: planPriceIn(format, PRO_TRIAL.plan, PRO_TRIAL.interval),
                    perInterval: t.perInterval[PRO_TRIAL.interval],
                  })} ${t.noCommitment.trial}`
                : fmt(
                    first && card.interval === "month" ? t.first.renews : t.renews[card.interval],
                    { first: firstPrice, price: planPriceIn(format, plan, card.interval) },
                  )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
