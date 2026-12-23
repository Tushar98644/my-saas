import {
  applicationLimit,
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  isPaidPlan,
  PLANS,
  resumeLimit,
  type Feature,
  type PlanId,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import {
  countClaimWith,
  JOB_COUNTS_FALLBACK,
  type JobCounts,
} from "@/features/jobs/lib/companies/counts";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { joinList, type PricingMessages } from "./price-copy";

export type PlanCopy = {
  summary: string;
  lead?: string;
  features: readonly string[];
  quota: string;
  note: string;
};

export type PlanCopyMessages = Pick<PricingMessages, "prices" | "features" | "copy">;

const QUOTA: readonly Feature[] = ["tailor", "letter", "answer", "fix"];

function quotaLine(t: PlanCopyMessages, format: Format, plan: PlanId): string {
  const words = t.copy.quota;
  if (!isPaidPlan(plan)) {
    return fmt(words.free, {
      resumes: format.plural(t.copy.resumes, resumeLimit("free")),
      fix: format.number(PLANS.free.limits.fix),
      fixLabel: t.features.fix,
      tailor: format.number(PLANS.free.limits.tailor),
      tailorLabel: t.features.tailor,
      period: t.prices.perPeriod,
    });
  }
  const items = QUOTA.map((feature) =>
    fmt(words.item, {
      count: format.number(PLANS[plan].limits[feature]),
      label: t.features[feature],
    }),
  );
  return fmt(words.paid, { items: items.join(" · "), period: t.prices.perPeriod });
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
    format.plural(outcomes.track, applicationLimit("free")),
  ];
}

function proTools(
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
        quota: quotaLine(t, format, "pro"),
        note: copy.pro.note,
      };
    }
  }
}
