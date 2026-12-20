"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_INTERVAL,
  PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type Feature,
  type PaidPlanId,
} from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { perWeekUsd, threeMonthSavingsUsd } from "@/lib/billing/prices";
import { planPriceIn, trialPriceIn, usdIn } from "./local-prices";
import s from "./plan-offer.module.css";
import type { OfferCard } from "./upgrade-offer";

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
}: PlanOfferProps) {
  const t = useMessages("upgrade").offer;
  const format = useFormat();
  const name = useId();
  const open = cards.filter((card) => !card.current);
  const card = open.find((one) => one.plan === focusPlan) ?? open[0];
  if (!card) return null;

  const { plan, trial } = card;
  const pending = pendingPlan === plan;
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
    <div className={s.offer}>
      <div>
        <h3 className={s.title}>{fmt(t.gets, { plan: PLANS[plan].name })}</h3>
        <ul role="list" className={s.gets}>
          {points.map((point) => (
            <li key={point}>
              <Check aria-hidden />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
      <fieldset className={s.lengths}>
        {intervals.length > 1 ? <legend className={s.title}>{t.howLong}</legend> : null}
        {intervals.map((value) => {
          const saved = value === "3month" ? threeMonthSavingsUsd(plan) : 0;
          return (
            <label key={value} className={s.length}>
              <input
                type="radio"
                name={name}
                value={value}
                checked={value === interval}
                onChange={() => onIntervalChange(value)}
              />
              <span className={s.name}>{t.intervals[value]}</span>
              <span className={s.price}>
                <b>{planPriceIn(format, plan, value)}</b>
                {saved > 0 ? (
                  <span className={s.tag}>{fmt(t.save, { amount: usdIn(format, saved) })}</span>
                ) : value === DEFAULT_INTERVAL && intervals.length > 1 ? (
                  <span className={s.tag}>{t.suggested}</span>
                ) : null}
              </span>
              <span className={s.week}>
                {fmt(t.perWeek, { price: usdIn(format, perWeekUsd(plan, value)) })}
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
          <p className={s.fine}>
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
                : t.noCommitment.plan}
          </p>
        </div>
      ) : null}
    </div>
  );
}
