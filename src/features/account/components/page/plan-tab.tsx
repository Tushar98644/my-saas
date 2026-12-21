"use client";

import { useState } from "react";
import { LazyUpgradeDialog } from "@/features/account/components/lazy-dialogs";
import type { Me } from "@/features/account/components/use-me";
import { nextPlan } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import { BillingHistoryCard } from "./billing-history";
import { CreditCard } from "./credit-card";
import { PaymentMethodCard } from "./payment-method";
import { planView } from "./plan-copy";
import { PlanSummary } from "./plan-summary";
import { useBillingHistory } from "./use-billing-history";
import { UsageMeters } from "./usage-meters";

export function PlanTab({ me, user }: { me: Me; user: SessionUser }) {
  const [changing, setChanging] = useState(false);
  const history = useBillingHistory(me);
  const view = planView(me);
  if (!view) return null;
  const billed = view.kind !== "free";
  const paidBefore = (history.history?.payments.length ?? 0) > 0;
  const upgradable = nextPlan(user.plan) !== null && view.kind !== "held";

  return (
    <div className="flex flex-col gap-4">
      <PlanSummary me={me} view={view} onChangePlan={() => setChanging(true)} />
      <UsageMeters
        me={me}
        plan={user.plan}
        onUpgrade={upgradable ? () => setChanging(true) : undefined}
      />
      {me.billing.credit && (me.billing.credit.usable || me.billing.credit.balanceCents > 0) ? (
        <CreditCard me={me} />
      ) : null}
      {history.status !== "off" && billed ? <PaymentMethodCard state={history} /> : null}
      {history.status !== "off" && (billed || paidBefore) ? (
        <BillingHistoryCard state={history} />
      ) : null}
      {/* One dialog for Change plan and the near-limit note: it opens on the next plan up, priced before any charge. */}
      <LazyUpgradeDialog open={changing} onOpenChange={setChanging} />
    </div>
  );
}
