import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { IntentLink } from "@/components/site/intent-link";
import { PLANS, type PlanId } from "@/config/plans";
import { cn } from "@/lib/utils";
import type { PlanCopy } from "./plan-features";

type PlanCardProps = {
  planId: PlanId;
  copy: PlanCopy;
  price: { amount: string; period: string; spoken: string };
  cta: { href: string; label: string; primary: boolean };
  note: string;
};

// The plans side by side: one white sheet in two halves, their prices, lists and buttons on the same lines.
export function PlanCards({ plans }: { plans: readonly PlanCardProps[] }) {
  return (
    <div className={cn(k.panel, "grid lg:grid-cols-2")}>
      {plans.map((plan) => (
        <PlanCard key={plan.planId} {...plan} />
      ))}
    </div>
  );
}

function PlanCard({ planId, copy, price, cta, note }: PlanCardProps) {
  // What a plan has on top of another ("Everything in Free, plus:") is a row like the others, so both lists line up.
  const rows = copy.lead ? [copy.lead, ...copy.features] : copy.features;
  return (
    <div className="grid content-start gap-5 border-border p-6 not-first:border-t max-sm:p-4 lg:row-span-3 lg:grid-rows-subgrid lg:not-first:border-t-0 lg:not-first:border-l">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h3 className="text-[16px]/6 font-semibold text-ink">{PLANS[planId].name}</h3>
          <p className={k.body}>{copy.summary}</p>
        </div>
        <p className="flex flex-none items-baseline gap-1">
          <span className="font-display text-[34px]/none text-ink lining-nums">{price.amount}</span>
          <span aria-hidden="true" className="text-[14px] text-muted">
            {price.period}
          </span>
          <span className="sr-only">{price.spoken}</span>
        </p>
      </div>
      <ul className="grid content-start gap-2.5">
        {rows.map((row) =>
          row === copy.lead ? (
            <li key={row} className="text-[15px]/[1.45] font-medium text-ink">
              {row}
            </li>
          ) : (
            <li key={row} className="flex items-start gap-3 text-[15px]/[1.45] text-muted">
              <Icon name="check" className="mt-[3px] size-4 flex-none text-accent" />
              {row}
            </li>
          ),
        )}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <IntentLink
          href={cta.href}
          className={siteButton({ variant: cta.primary ? "primary" : "ghost" })}
        >
          {cta.label}
        </IntentLink>
        <p className={k.note}>{note}</p>
      </div>
    </div>
  );
}
