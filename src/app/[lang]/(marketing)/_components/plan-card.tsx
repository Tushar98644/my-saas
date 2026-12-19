import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { IntentLink } from "@/components/site/intent-link";
import { PLANS, type PlanId } from "@/config/plans";
import { cn } from "@/lib/utils";
import type { PlanCopy } from "./plan-features";

// The plan sheet: one raised panel whose 1px gaps draw the hairlines between plans.
export const PLANS_PANEL =
  "grid gap-px overflow-hidden rounded-3xl bg-(--line) shadow-(--ring) lg:grid-cols-2";

type PlanCardProps = {
  planId: PlanId;
  copy: PlanCopy;
  price: { amount: string; period: string; spoken: string };
  cta: { href: string; label: string; primary: boolean };
  notes: readonly string[];
};

export function PlanCard({ planId, copy, price, cta, notes }: PlanCardProps) {
  return (
    <div className="relative flex flex-col bg-(--surface) p-6 sm:p-8 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-0 xl:p-10">
      <h3 className="text-xl/7 font-semibold tracking-[-0.02em] text-(--ink)">
        {PLANS[planId].name}
      </h3>
      <p className="mt-2 text-sm/6 text-pretty text-(--ink-2)">{copy.summary}</p>
      <div className="mt-7">
        <p className="flex flex-wrap items-baseline gap-2">
          <span className="text-5xl/none font-semibold tracking-[-0.045em] text-(--ink) lining-nums tabular-nums">
            {price.amount}
          </span>
          <span aria-hidden="true" className="text-sm text-(--ink-2)">
            {price.period}
          </span>
          <span className="sr-only">{price.spoken}</span>
        </p>
        <IntentLink
          href={cta.href}
          className={siteButton({
            variant: cta.primary ? "primary" : "ghost",
            className: "mt-7 w-full",
          })}
        >
          {cta.label}
        </IntentLink>
        {notes.map((line, index) => (
          <p
            key={line}
            className={cn(k.note, "text-center text-pretty", index === 0 ? "mt-3" : "mt-1")}
          >
            {line}
          </p>
        ))}
      </div>
      <div className="mt-8 border-t border-(--line) pt-7">
        {copy.lead ? <p className="mb-4 text-sm/6 font-medium text-(--ink)">{copy.lead}</p> : null}
        <ul className="flex flex-col gap-4">
          {copy.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-sm/[1.45] text-(--ink-2)">
              <Icon
                name="check"
                className="mt-0.5 size-[15px] [stroke-width:2.2] text-(--accent)"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
