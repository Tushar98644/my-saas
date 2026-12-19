import {
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  isPaidPlan,
  PLANS,
  planLimits,
  resumeLimit,
  type AllowancePeriod,
  type Feature,
  type PlanId,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { countClaimWith, JOB_COUNTS_FALLBACK, type JobCounts } from "@/lib/job-feed/counts";
import { TEMPLATE_INFO } from "@/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/lib/resume/schema";
import { joinList, type PricingMessages } from "./price-copy";

export type PlanCopy = {
  summary: string;
  lead?: string;
  features: readonly string[];
  quota: string;
  note: string;
};

export type PlanCopyMessages = Pick<PricingMessages, "prices" | "features" | "copy">;

function periodOf(plan: PlanId, period: AllowancePeriod): AllowancePeriod {
  return isPaidPlan(plan) ? period : "month";
}

export function limitLine(
  t: PlanCopyMessages,
  format: Format,
  plan: PlanId,
  feature: Feature,
  period: AllowancePeriod = "month",
): string {
  const kind = periodOf(plan, period);
  return fmt(t.copy.limit, {
    count: format.number(planLimits(plan, kind)[feature]),
    label: t.features[feature],
    period: t.prices.perPeriod[kind],
  });
}

const QUOTA: readonly Feature[] = ["tailor", "letter", "fix"];

export function quotaLine(
  t: PlanCopyMessages,
  format: Format,
  plan: PlanId,
  period: AllowancePeriod = "month",
): string {
  const kind = periodOf(plan, period);
  const words = t.copy.quota;
  if (!isPaidPlan(plan)) {
    return fmt(words.free, {
      resumes: format.plural(t.copy.resumes, resumeLimit("free")),
      fix: format.number(PLANS.free.limits.fix),
      fixLabel: t.features.fix,
      tailor: format.number(PLANS.free.limits.tailor),
      tailorLabel: t.features.tailor,
      period: t.prices.perPeriod[kind],
    });
  }
  const limits = planLimits(plan, kind);
  const items = QUOTA.map((feature) =>
    fmt(words.item, {
      count: format.number(limits[feature]),
      label: feature === "letter" ? words.letters : t.features[feature],
    }),
  );
  return fmt(words.paid, { items: items.join(" · "), period: t.prices.perPeriod[kind] });
}

function freeOutcomes(t: PlanCopyMessages, format: Format): string[] {
  const outcomes = t.copy.free.outcomes;
  const formats = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name);
  return [
    fmt(outcomes.matches, { count: format.number(FREE_JOB_MATCHES) }),
    outcomes.extension,
    outcomes.upload,
    format.plural(outcomes.tailor, PLANS.free.limits.tailor),
    fmt(outcomes.download, { formats: joinList(format, formats, "or") }),
    outcomes.track,
  ];
}

export function proTools(
  t: PlanCopyMessages,
  format: Format,
  jobs: JobCounts = JOB_COUNTS_FALLBACK,
): readonly string[] {
  const tools = t.copy.pro.tools;
  const open = countClaimWith(format.number, jobs.open);
  return [
    open ? fmt(tools.jobs, { open }) : tools.jobsNoCount,
    tools.apply,
    tools.links,
    fmt(tools.formats, {
      formats: format.number(TEMPLATE_IDS.length),
      resumes: format.number(resumeLimit("pro")),
    }),
  ];
}

export function planCopy(
  t: PlanCopyMessages,
  format: Format,
  plan: PlanId,
  period: AllowancePeriod = "month",
  jobs: JobCounts = JOB_COUNTS_FALLBACK,
): PlanCopy {
  const copy = t.copy;
  switch (plan) {
    case "free":
      return {
        summary: copy.free.summary,
        features: freeOutcomes(t, format),
        quota: quotaLine(t, format, "free"),
        note: copy.free.note,
      };
    case "pro": {
      const [matches, ...rest] = proTools(t, format, jobs);
      return {
        summary: copy.pro.summary,
        lead: copy.pro.lead,
        features: [matches!, copy.pro.ai.tailor, ...rest],
        quota: quotaLine(t, format, "pro", period),
        note: copy.pro.note,
      };
    }
  }
}
