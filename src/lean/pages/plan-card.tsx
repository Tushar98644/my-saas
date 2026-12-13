/** @jsxImportSource @/lean */
// The pricing page's plan cards (app/[lang]/(marketing)/_components/plan-card.tsx) as lean HTML. The page prints
// them signed out; the pricing script (src/lean/client/pricing.ts) prints the same parts again in the browser when
// the period changes or a signed-in visitor's plan is known, so both go through these templates and the same
// planCards() rules. Nothing here may import server code: it is bundled into that script.
import type { PlanPrice } from "@/app/[lang]/(marketing)/_components/plan-card";
import type { PlanCardState, PlanMessages } from "@/app/[lang]/(marketing)/_components/plan-ctas";
import type { PlanCopy } from "@/app/[lang]/(marketing)/_components/plan-features";
import { ROUTES } from "@/components/site/routes";
import { PLANS, type PlanId } from "@/config/plans";
import type { Html } from "../jsx-runtime";

type PlanLabels = Pick<PlanMessages["plans"], "referencePrice" | "manage">;

// Phones stack the lead card first, so desktop puts each card back in plan order (pricing-plans.tsx).
const DESKTOP_ORDER: Record<PlanId, string> = { free: "y1", pro: "y2", max: "y3" };

// The card's own classes: the lead plan's mint wash (yl), and its desktop place once a card leads.
export function cardClass(card: PlanCardState, leads: boolean): string {
  return ["yc", card.badge?.tone === "ink" ? "yl" : null, leads ? DESKTOP_ORDER[card.plan] : null]
    .filter(Boolean)
    .join(" ");
}

// The card's first row: its name and badge.
export function CardHead({
  card,
  as: Heading = "h2",
}: {
  card: PlanCardState;
  as?: "h2" | "h3";
}): Html {
  const badge = card.badge;
  return (
    <div>
      <Heading>{PLANS[card.plan].name}</Heading>
      {badge ? <span class={badge.tone === "ink" ? "yb" : "yb n"}>{badge.label}</span> : null}
    </div>
  );
}

// The card's third row: the price, the button (or the link to manage the plan) and its notes.
export function CardPrice({
  card,
  price,
  labels,
}: {
  card: PlanCardState;
  price: PlanPrice;
  labels: PlanLabels;
}): Html {
  const { cta, manage, notes } = card;
  const variant = card.plan === "max" ? "yk" : cta?.primary ? "p" : "g";
  return (
    <div class="yv">
      <p>
        {price.reference ? (
          <s>
            <span class="sr">{labels.referencePrice}</span>
            {price.reference}
          </s>
        ) : null}
        <span class="ya">{price.amount}</span>
        <span aria-hidden="true">{price.period}</span>
        <span class="sr">{price.spoken}</span>
        {price.badge ? <span class="yb n">{price.badge}</span> : null}
      </p>
      {cta ? (
        <a class={`b ${variant}`} href={cta.href}>
          {cta.label}
        </a>
      ) : manage ? (
        <p class="ym">
          <a href={ROUTES.dashboardAccount}>{labels.manage}</a>
        </p>
      ) : null}
      {notes.map((line) => (
        <p class="yn">{line}</p>
      ))}
    </div>
  );
}

// A whole card: the four rows the desktop grid lines up across cards (lg:grid-rows-subgrid).
export function PlanCardView({
  card,
  copy,
  price,
  labels,
  leads,
}: {
  card: PlanCardState;
  copy: PlanCopy;
  price: PlanPrice;
  labels: PlanLabels;
  leads: boolean;
}): Html {
  return (
    <div class={cardClass(card, leads)} data-p={card.plan}>
      <CardHead card={card} />
      <p>{copy.summary}</p>
      <CardPrice card={card} price={price} labels={labels} />
      <div class="ye">
        {copy.lead ? <p>{copy.lead}</p> : null}
        <ul>
          {copy.features.map((feature) => (
            <li>{feature}</li>
          ))}
        </ul>
        <p class="yz">{copy.quota}</p>
      </div>
    </div>
  );
}
