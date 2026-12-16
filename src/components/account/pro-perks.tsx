import { Check } from "lucide-react";
import {
  applicationLimit,
  FEATURE_LABELS,
  FEATURES,
  FREE_JOB_MATCHES,
  PLANS,
  planLimits,
  PRO_TRIAL,
  resumeLimit,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import { trialPrice } from "@/lib/billing/prices";
import { TEMPLATE_IDS } from "@/lib/resume/schema";
import { perPeriod, PLAN_PROMISES, resetRule } from "@/lib/usage-copy";
import { cn, pluralize } from "@/lib/utils";

const count = new Intl.NumberFormat("en-US");

export type PlanPerksProps = {
  plan: PaidPlanId;
  interval?: BillingInterval;
  trial?: boolean;
  className?: string;
};

function Perk({ title, detail }: { title: string; detail: string }) {
  return (
    <li className="flex items-start gap-3">
      <Check className="mt-0.5 size-5 shrink-0 text-ink" aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-medium text-ink">{title}</p>
        <p className="text-muted">{detail}</p>
      </div>
    </li>
  );
}

export function PlanPerks({ plan, interval = "month", trial = false, className }: PlanPerksProps) {
  const limits = planLimits(plan, "month");
  const belowId = plan === "max" ? "pro" : "free";
  const below = planLimits(belowId, "month");
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <ul className="flex flex-col gap-3">
        {FEATURES.map((feature) => (
          <Perk
            key={feature}
            title={
              trial
                ? `${count.format(PRO_TRIAL.limits[feature])} ${FEATURE_LABELS[feature]} ${perPeriod("trial")}`
                : `${count.format(limits[feature])} ${FEATURE_LABELS[feature]} ${perPeriod("month")}`
            }
            detail={
              trial
                ? `Then ${count.format(limits[feature])} ${perPeriod("month")} on ${PLANS[plan].name}.`
                : below[feature] === 0
                  ? `Not on ${PLANS[belowId].name}.`
                  : belowId === "free"
                    ? `${PLANS.free.name} has ${count.format(below[feature])} ${perPeriod("month")}.`
                    : `${PLANS[belowId].name} has ${count.format(below[feature])}.`
            }
          />
        ))}
        {belowId === "free" ? (
          <>
            <Perk
              title={`All ${TEMPLATE_IDS.length} formats, up to ${count.format(resumeLimit(plan))} resumes and Word downloads`}
              detail={`Free has ${pluralize(resumeLimit("free"), "resume")}, Classic and Compact, and PDFs.`}
            />
            <Perk
              title="Every job match, tracking updates from your job emails, share links and the work-rights check"
              detail={`Free has your ${FREE_JOB_MATCHES} closest matches.`}
            />
            <Perk
              title="A portfolio page from your resume"
              detail={
                trial ? "Build and preview it now. It goes public once Pro starts." : "Not on Free."
              }
            />
          </>
        ) : (
          <Perk
            title={`Up to ${count.format(resumeLimit(plan))} resumes and ${count.format(applicationLimit(plan))} tracked applications`}
            detail={`${PLANS[belowId].name} has ${count.format(resumeLimit(belowId))} and ${count.format(applicationLimit(belowId))}.`}
          />
        )}
      </ul>
      <p className="text-xs text-muted">
        {trial
          ? `${trialPrice()} for ${PRO_TRIAL.days} days. Cancel before the trial ends and you pay nothing more.`
          : resetRule(interval)}{" "}
        {PLAN_PROMISES}
      </p>
    </div>
  );
}
