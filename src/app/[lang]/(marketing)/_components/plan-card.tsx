import { siteButton } from "@/components/site-v2/button";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { PLANS, type PlanId } from "@/config/plans";
import { cn } from "@/lib/utils";
import type { PricingMessages } from "./price-copy";
import type { PlanBadge, PlanCta } from "./plan-ctas";
import type { PlanCopy } from "./plan-features";

// The home page's plan sheet: one raised panel whose 1px gaps draw the hairlines between plans.
export function plansPanelClasses(count: number): string {
  return cn(
    "grid gap-px overflow-hidden rounded-3xl bg-(--line) shadow-[var(--ring),var(--sh-3)]",
    count >= 3 ? "lg:grid-cols-3" : "lg:grid-cols-2",
  );
}

const PILL = cn(
  k.mono,
  "inline-flex h-6 w-fit shrink-0 items-center rounded-full px-3 text-xs/none font-medium whitespace-nowrap",
);

const PILL_TONES: Record<PlanBadge["tone"], string> = {
  ink: "bg-(--accent-soft) text-(--accent-ink) shadow-[inset_0_0_0_1px_var(--accent-line)]",
  neutral: "bg-(--surface-3) text-(--ink-2) shadow-[inset_0_0_0_1px_var(--line)]",
};

// The lead plan's mint wash and the accent hairline along its top (home-v2 .plan.pro).
const LEAD =
  "bg-[radial-gradient(110%_55%_at_50%_0%,var(--mint),transparent_70%),var(--surface)] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,var(--accent),transparent)]";

export type PlanPrice = {
  amount: string;
  period: string;
  spoken: string;
  reference?: string;
  badge?: string;
};

export type PlanCardLabels = Pick<PricingMessages["plans"], "referencePrice" | "manage">;

export type PlanCardProps = {
  planId: PlanId;
  copy: PlanCopy;
  labels: PlanCardLabels;
  headingAs?: "h2" | "h3";
  badge?: PlanBadge | null;
  price: PlanPrice;
  cta: PlanCta | null;
  manage?: boolean;
  notes?: readonly string[];
  className?: string;
};

export function PlanCard({
  planId,
  copy,
  labels,
  headingAs: Heading = "h3",
  badge = null,
  price,
  cta,
  manage = false,
  notes = [],
  className,
}: PlanCardProps) {
  const plan = PLANS[planId];
  return (
    <div
      className={cn(
        "relative flex flex-col bg-(--surface) p-6 sm:p-8 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:gap-0 xl:p-10",
        badge?.tone === "ink" && LEAD,
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading className="text-xl/7 font-semibold tracking-[-0.02em] text-(--ink)">
          {plan.name}
        </Heading>
        {badge ? <span className={cn(PILL, PILL_TONES[badge.tone])}>{badge.label}</span> : null}
      </div>
      <p className="mt-2 text-sm/6 text-pretty text-(--ink-2)">{copy.summary}</p>
      <div className="mt-7">
        <p className="flex flex-wrap items-baseline gap-2">
          {price.reference ? (
            <s className="text-base text-(--ink-3) lining-nums tabular-nums">
              <span className="sr-only">{labels.referencePrice}</span>
              {price.reference}
            </s>
          ) : null}
          <span className="text-5xl/none font-semibold tracking-[-0.045em] text-(--ink) lining-nums tabular-nums">
            {price.amount}
          </span>
          <span aria-hidden="true" className="text-sm text-(--ink-2)">
            {price.period}
          </span>
          <span className="sr-only">{price.spoken}</span>
          {price.badge ? (
            <span className={cn(PILL, PILL_TONES.neutral, "self-center")}>{price.badge}</span>
          ) : null}
        </p>
        {cta ? (
          <IntentLink
            href={cta.href}
            className={siteButton({
              variant: planId === "max" ? "max" : cta.primary ? "primary" : "ghost",
              className: "mt-7 w-full",
            })}
          >
            {cta.label}
          </IntentLink>
        ) : manage ? (
          <p className="mt-7 flex h-10 items-center justify-center text-sm">
            <TextLink href={ROUTES.dashboardAccount}>{labels.manage}</TextLink>
          </p>
        ) : null}
        {notes.map((line, index) => (
          <p
            key={line}
            className={cn(
              k.note,
              "text-center text-pretty",
              index === 0 ? "mt-3" : "mt-1",
              !cta && !manage && index === 0 && "mt-7",
            )}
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
