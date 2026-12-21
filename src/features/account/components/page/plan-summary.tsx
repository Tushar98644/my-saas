"use client";

import { CircleCheck, CircleX, CreditCard, TriangleExclamationPoint } from "lucide-react";
import { useState } from "react";
import { BillingNote } from "@/features/account/components/upgrade/billing-note";
import { useBillingRedirect } from "@/features/account/components/upgrade/use-billing-redirect";
import type { Me } from "@/features/account/components/use-me";
import { PageLink } from "@/components/site/page-link";
import { ROUTES } from "@/components/site/routes";
import { useNow } from "@/features/studio/components/use-now";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SiteButton, siteButton } from "@/components/site/button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Otto, type OttoPose } from "@/components/mascot/otto";
import { cn } from "@/lib/utils";
import { k } from "@/components/site/kit";
import { LivePill } from "@/components/ui/live-pill";
import { PLANS, PRO_TRIAL } from "@/config/plans";
import { trialPriceIn } from "@/features/account/components/upgrade/local-prices";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import {
  nextStep,
  planName,
  planPill,
  priceParts,
  longerOffer,
  type Pill,
  type PlanView,
  type PlanWords,
} from "./plan-copy";

function PlanPill({ pill }: { pill: Pill }) {
  switch (pill.tone) {
    case "live":
      return (
        <LivePill announce={false} className="h-6 animate-none gap-1.5 px-2.5 text-xs">
          {pill.label}
        </LivePill>
      );
    case "pass":
      return (
        <Badge variant="pass">
          <CircleCheck className="text-pass" />
          {pill.label}
        </Badge>
      );
    case "fail":
      return (
        <Badge variant="fail">
          <CircleX className="text-fail" />
          {pill.label}
        </Badge>
      );
    case "warn":
      return (
        <Badge variant="warn">
          <TriangleExclamationPoint className="text-warn" />
          {pill.label}
        </Badge>
      );
    case "neutral":
      return <Badge>{pill.label}</Badge>;
  }
}

type Redirect = ReturnType<typeof useBillingRedirect>;

// Otto beside the plan, as on the dashboard's Up next card: a tint and a pose for where the plan stands.
const ART: Record<PlanView["kind"], { tint: string; pose: OttoPose }> = {
  free: { tint: "tint-sand", pose: "wave" },
  trial: { tint: "tint-sky", pose: "point" },
  paid: { tint: "tint-mint", pose: "cheer" },
  held: { tint: "tint-sand", pose: "worried" },
};

function PlanArt({ kind }: { kind: PlanView["kind"] }) {
  const { tint, pose } = ART[kind];
  return (
    <div
      aria-hidden
      className={cn(
        "art-panel relative hidden shrink-0 overflow-hidden rounded-[14px] sm:block sm:w-32",
        tint,
      )}
    >
      <Otto
        pose={pose}
        size={72}
        lively
        settle
        className="absolute -bottom-1 left-1/2 -translate-x-1/2"
      />
    </div>
  );
}

export function PlanSummary({
  me,
  view,
  onChangePlan,
}: {
  me: Me;
  view: PlanView;
  onChangePlan: () => void;
}) {
  const words = useMessages("account").plan;
  const format = useFormat();
  const now = useNow();
  const portal = useBillingRedirect("portal");
  const checkout = useBillingRedirect("checkout");
  const price = priceParts(words, format, view);
  const mode = me.billing.mode;
  const yearly = mode === "disabled" ? null : longerOffer(words, format, view, me.billing.offer);

  return (
    <Card
      id="plan"
      role="region"
      aria-labelledby="plan-title"
      className="gap-2 p-2 sm:flex-row sm:gap-2 sm:p-2"
    >
      <PlanArt kind={view.kind} />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-2 sm:p-3">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <p aria-hidden className={cn(k.eyebrow, "text-[13px]/[1.4]")}>
              {words.eyebrow}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="plan-title"
                className="text-3xl/9 font-semibold tracking-[-0.03em] text-ink sm:text-4xl/10"
              >
                <span className="sr-only">{words.srTitle}</span>
                {planName(view)}
              </h2>
              <PlanPill pill={planPill(words, format, view, now)} />
            </div>
          </div>
          {price ? (
            <div className="flex flex-col sm:items-end">
              <p className="flex items-baseline gap-0.5 text-ink">
                <span className="text-2xl font-semibold lining-nums tabular-nums">
                  {price.amount}
                </span>
                {price.per ? <span className="text-sm text-muted">{price.per}</span> : null}
              </p>
              {price.note ? <p className="text-sm text-muted">{price.note}</p> : null}
            </div>
          ) : null}
        </div>

        {view.kind === "held" ? (
          <Alert
            variant="error"
            title={words.heldTitle}
            action={
              <SiteButton onClick={() => void portal.go()} loading={portal.pending}>
                <CreditCard />
                {words.updateCard}
              </SiteButton>
            }
          >
            {words.heldDetail}
          </Alert>
        ) : (
          <>
            <p className="max-w-prose text-sm/6 text-pretty text-muted">
              {nextStep(words, format, view)}
            </p>
            <PlanActions
              words={words}
              view={view}
              onChangePlan={onChangePlan}
              portal={portal}
              checkout={checkout}
              billingOff={mode === "disabled"}
            />
          </>
        )}

        {yearly ? (
          <YearlyRow label={words.howToSwitch} line={yearly.line} how={yearly.how} />
        ) : null}

        {mode === "mock" && view.kind !== "free" ? (
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge>{words.testMode}</Badge>
            {words.testModeLine}
          </p>
        ) : view.kind === "free" ? (
          <BillingNote mode={mode} />
        ) : null}
      </div>
    </Card>
  );
}

function YearlyRow({ label, line, how }: { label: string; line: string; how: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-sm/6 text-ink">{line}</p>
        <Button
          variant="link"
          size="sm"
          aria-expanded={open}
          aria-controls="yearly-how"
          onClick={() => setOpen((shown) => !shown)}
          className="self-start px-0 sm:self-auto"
        >
          {label}
        </Button>
      </div>
      {open ? (
        <p id="yearly-how" className="max-w-prose text-sm/6 text-muted">
          {how}
        </p>
      ) : null}
    </div>
  );
}

function PlanActions({
  words,
  view,
  onChangePlan,
  portal,
  checkout,
  billingOff,
}: {
  words: PlanWords;
  view: Exclude<PlanView, { kind: "held" }>;
  onChangePlan: () => void;
  portal: Redirect;
  checkout: Redirect;
  billingOff: boolean;
}) {
  const format = useFormat();
  const compare = (
    <PageLink
      href={ROUTES.pricing}
      className={siteButton({ variant: "quiet", className: "w-full sm:w-auto" })}
    >
      {words.compare}
    </PageLink>
  );
  const row = "flex flex-col gap-2 sm:flex-row sm:flex-wrap";
  // The kit's key has a slight gradient; here it's one flat colour.
  const flat = "w-full [background:var(--brand)] sm:w-auto";

  if (view.kind === "free") {
    if (billingOff) return <div className={row}>{compare}</div>;
    return (
      <div className={row}>
        {view.trialOffered ? (
          <SiteButton
            onClick={() => void checkout.go(PRO_TRIAL.plan, PRO_TRIAL.interval)}
            loading={checkout.pending}
            className={flat}
          >
            {fmt(words.tryFor, { plan: PLANS[PRO_TRIAL.plan].name, price: trialPriceIn(format) })}
          </SiteButton>
        ) : (
          <SiteButton onClick={onChangePlan} className={flat}>
            {fmt(words.upgradeTo, { plan: PLANS.pro.name })}
          </SiteButton>
        )}
        {compare}
      </div>
    );
  }

  if (billingOff) return <div className={row}>{compare}</div>;

  if (view.ending) {
    return (
      <div className={row}>
        <SiteButton
          variant="ghost"
          onClick={() => void portal.go()}
          loading={portal.pending}
          className="w-full sm:w-auto"
        >
          {view.kind === "trial" ? words.resumeTrial : words.resumePlan}
        </SiteButton>
        {compare}
      </div>
    );
  }

  return (
    <div className={row}>
      {/* Pro is the only paid plan: nothing to move up to, so this compares plans instead. */}
      {compare}
      <SiteButton
        variant="quiet"
        onClick={() => void portal.go()}
        loading={portal.pending}
        className="w-full sm:w-auto"
      >
        {view.kind === "trial" ? words.cancelTrial : words.cancelPlan}
      </SiteButton>
    </div>
  );
}
