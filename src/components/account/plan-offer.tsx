"use client";

import { Check } from "lucide-react";
import { useId, useState } from "react";
import { Otto } from "@/components/mascot/otto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PLANS,
  planLimits,
  PRICES_USD,
  PRO_TRIAL,
  type BillingInterval,
  type Feature,
  type PaidPlanId,
} from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { yearlySavingsPercent } from "@/lib/billing/prices";
import { cn } from "@/lib/utils";
import { planPriceIn, trialPriceIn, usdIn } from "./local-prices";
import { ReferencePrice } from "./reference-price";
import type { OfferCard } from "./upgrade-offer";

const SHORT_HIGHLIGHTS: readonly Feature[] = ["tailor", "fix"];

export type OfferWords = Messages["upgrade"]["offer"];

// lib/billing/prices' sentences in the reader's language; English reads as they do.
export function offerPrices(t: OfferWords, format: Format) {
  const planPrice = (plan: PaidPlanId, interval: BillingInterval) =>
    planPriceIn(format, plan, interval);
  const perMonth = (plan: PaidPlanId) =>
    usdIn(format, Math.round((PRICES_USD[plan].year / 12) * 100) / 100);
  return {
    planPrice,
    perMonth,
    priceLabel: (plan: PaidPlanId, interval: BillingInterval) =>
      `${planPrice(plan, interval)}${t.per[interval]}`,
    trialSentence: () =>
      fmt(t.trialSentence, {
        price: trialPriceIn(format),
        days: PRO_TRIAL.days,
        planPrice: planPrice(PRO_TRIAL.plan, PRO_TRIAL.interval),
        perInterval: t.perInterval[PRO_TRIAL.interval],
      }),
    endsTrialSentence: (plan: PaidPlanId, interval: BillingInterval) =>
      fmt(t.endsTrial, {
        trialPlan: PLANS[PRO_TRIAL.plan].name,
        plan: PLANS[plan].name,
        priceLabel: `${planPrice(plan, interval)}${t.per[interval]}`,
      }),
    priceSentence: (plan: PaidPlanId, interval: BillingInterval) => {
      const price = planPrice(plan, interval);
      if (interval === "month") return fmt(t.monthly, { price });
      const savings = yearlySavingsPercent(plan);
      return savings > 0
        ? fmt(t.yearly, { price, perMonth: perMonth(plan), savings })
        : fmt(t.yearlyFlat, { price });
    },
  };
}

export function useOfferWords(): OfferWords {
  return useMessages("upgrade").offer;
}

export type PlanOfferProps = {
  cards: readonly OfferCard[];
  intervals: readonly BillingInterval[];
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  onChoose?: (card: OfferCard) => void;
  focusPlan?: PaidPlanId | null;
  pendingPlan?: PaidPlanId | null;
  disabled?: boolean;
};

// The usual plan picker: one side says what the picked plan gives you, the other picks it.
// Plans are rows to pick from, and one button acts on the picked row.
export function PlanOffer({
  cards,
  intervals,
  interval,
  onIntervalChange,
  onChoose,
  focusPlan,
  pendingPlan = null,
  disabled = false,
}: PlanOfferProps) {
  const t = useOfferWords();
  const choose = useMessages("upgrade").title.choose;
  const format = useFormat();
  const open = cards.filter((card) => !card.current);
  const first =
    open.find((card) => card.plan === focusPlan) ??
    open.find((card) => card.popular) ??
    open[0] ??
    null;
  const [pickedPlan, setPickedPlan] = useState<PaidPlanId | null>(first?.plan ?? null);
  const picked = open.find((card) => card.plan === pickedPlan) ?? first;
  const name = useId();
  const pending = picked !== null && pendingPlan === picked.plan;
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {picked ? <PlanPanel card={picked} /> : <div />}
      <div className="flex min-w-0 flex-col gap-3">
        {intervals.length > 1 ? (
          <fieldset className="flex gap-1 self-start rounded-lg bg-surface-muted p-0.5">
            <legend className="sr-only">{t.howOften}</legend>
            {intervals.map((value) => (
              <label key={value} className="relative">
                <input
                  type="radio"
                  name={`${name}-interval`}
                  value={value}
                  checked={value === interval}
                  onChange={() => onIntervalChange(value)}
                  className="peer sr-only"
                />
                <span className="flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-muted transition-colors peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-control peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:text-ink">
                  {t.intervals[value]}
                </span>
              </label>
            ))}
          </fieldset>
        ) : null}
        <div role="radiogroup" aria-label={choose} className="flex flex-col gap-2">
          {cards.map((card) => (
            <PlanRow
              key={card.plan}
              name={name}
              card={card}
              picked={interval}
              checked={!card.current && card.plan === picked?.plan}
              onPick={() => setPickedPlan(card.plan)}
            />
          ))}
        </div>
        {onChoose && picked ? (
          <Button
            className="mt-1 w-full"
            loading={pending}
            disabled={disabled || (pendingPlan !== null && !pending)}
            onClick={() => onChoose(picked)}
            autoFocus
            data-autofocus
          >
            {picked.trial
              ? fmt(t.tryPlan, { plan: PLANS[PRO_TRIAL.plan].name, days: PRO_TRIAL.days })
              : picked.endsTrial
                ? fmt(t.startNow, { plan: PLANS[picked.plan].name })
                : fmt(t.upgradeTo, { plan: PLANS[picked.plan].name })}
          </Button>
        ) : null}
        {picked?.endsTrial ? (
          <p className="text-xs/5 text-muted">
            {offerPrices(t, format).endsTrialSentence(picked.plan, picked.interval)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// What the picked plan gives you, on the app's mint panel with Otto.
function PlanPanel({ card }: { card: OfferCard }) {
  const t = useOfferWords();
  const format = useFormat();
  const { plan } = card;
  const period = card.trial ? "trial" : "month";
  const limits = card.trial ? PRO_TRIAL.limits : planLimits(plan, period);
  const points =
    plan === "pro"
      ? [t.proPoints.tailor, t.proPoints.apply, t.proPoints.jobs]
      : [
          t.everythingInPro,
          ...SHORT_HIGHLIGHTS.map((feature) =>
            fmt(t.highlight[period], {
              count: format.number(limits[feature]),
              label: t.labels[feature],
            }),
          ),
        ];
  return (
    <div className="art-panel relative flex flex-col gap-3 overflow-hidden rounded-2xl p-5 tint-mint">
      {/* Pointing at the plans, his arm and a slow float both loop while the dialog is open. */}
      <div className="-mb-1 -ml-1 self-start motion-safe:animate-scene-float">
        <Otto pose="point" size={80} lively />
      </div>
      <p className="text-base/6 font-semibold text-ink">
        {fmt(t.gets, { plan: PLANS[plan].name })}
      </p>
      <ul className="flex flex-col gap-2.5">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-sm/5 text-ink">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlanRow({
  name,
  card,
  picked,
  checked,
  onPick,
}: {
  name: string;
  card: OfferCard;
  picked: BillingInterval;
  checked: boolean;
  onPick: () => void;
}) {
  const t = useOfferWords();
  const format = useFormat();
  const prices = offerPrices(t, format);
  const { plan, interval } = card;
  const savings = interval === "year" ? yearlySavingsPercent(plan) : 0;
  const sub = card.trial
    ? fmt(t.trialThen, {
        planPrice: prices.planPrice(PRO_TRIAL.plan, PRO_TRIAL.interval),
        perInterval: t.perInterval[PRO_TRIAL.interval],
      })
    : interval !== picked
      ? t.monthlyOnly
      : interval === "year"
        ? fmt(t.aboutMonth, { price: prices.perMonth(plan) })
        : null;
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border bg-surface p-3.5 transition-colors",
        checked
          ? "border-primary/40 bg-primary/[0.03]"
          : "border-border hover:border-border-control",
        card.current && "cursor-default opacity-70",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        disabled={card.current}
        onChange={onPick}
        className="mt-1 size-4 shrink-0 accent-(--color-primary)"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="text-sm/5 font-semibold text-ink">{PLANS[plan].name}</span>
          {card.current ? (
            <Badge>{t.current}</Badge>
          ) : card.popular ? (
            <Badge variant="pass">{t.popular}</Badge>
          ) : null}
        </span>
        <span className="text-xs/5 text-pretty text-muted">{t.summary[plan]}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end text-right">
        {card.trial ? (
          <span className="text-sm/5 font-semibold text-ink tabular-nums">
            {trialPriceIn(format)}{" "}
            <span className="font-normal text-muted">
              {fmt(t.trialFor, { days: PRO_TRIAL.days })}
            </span>
          </span>
        ) : (
          <span className="flex items-baseline gap-1 text-sm/5 font-semibold text-ink tabular-nums">
            <ReferencePrice plan={plan} interval={interval} className="text-xs font-normal" />
            {prices.planPrice(plan, interval)}
            <span aria-hidden="true" className="font-normal text-muted">
              {t.per[interval]}
            </span>
            <span className="sr-only">{t.spoken[interval]}</span>
          </span>
        )}
        {sub ? <span className="text-xs/5 text-muted">{sub}</span> : null}
        {/* Under the price, so the name row never wraps. */}
        {savings > 0 ? (
          <span className="text-xs/5 font-medium text-primary">
            {fmt(t.save, { percent: savings })}
          </span>
        ) : null}
      </span>
    </label>
  );
}
