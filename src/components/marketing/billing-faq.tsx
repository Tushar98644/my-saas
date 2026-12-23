import type { ReactNode } from "react";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import {
  applicationLimit,
  FEATURES,
  FREE_JOB_MATCHES,
  FREE_TOOLS,
  MAX_TAILORED_COPIES,
  PLANS,
  resumeLimit,
  SAVED_JOB_LIMITS,
} from "@/config/plans";
import { TOPUP_LIMITS } from "@/config/topup";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Localize } from "@/i18n/pages";
import { rich } from "@/i18n/rich";
import type { FaqItem } from "./faq-list";
import { MERCHANT } from "./merchant";
import { creditCopy, usd, type PricingMessages } from "./price-copy";

const ORDER = [
  "free",
  "payments",
  "tax",
  "cancel",
  "refund",
  "limits",
  "switch",
  "cancelled",
] as const satisfies readonly (keyof PricingMessages["faq"])[];

function limitsAnswer(t: PricingMessages, format: Format): string {
  const words = t.faq.limits;
  const labels = t.features;
  const count = format.number;
  return [
    fmt(words.free, {
      fix: count(PLANS.free.limits.fix),
      fixLabel: labels.fix,
      tailor: count(PLANS.free.limits.tailor),
      tailorLabel: labels.tailor,
    }),
    fmt(words.monthly, {
      list: FEATURES.map((feature) =>
        fmt(words.monthlyItem, {
          label: labels[feature],
          pro: count(PLANS.pro.limits[feature]),
        }),
      ).join("; "),
    }),
    fmt(words.kept, {
      freeResumes: count(resumeLimit("free")),
      proResumes: count(resumeLimit("pro")),
      copies: count(MAX_TAILORED_COPIES),
      freeApplications: count(applicationLimit("free")),
      proApplications: count(applicationLimit("pro")),
      freeSaved: count(SAVED_JOB_LIMITS.free),
      proSaved: count(SAVED_JOB_LIMITS.pro),
    }),
    fmt(words.uploads, {
      freeUploads: count(FREE_TOOLS.import.free),
      proUploads: count(FREE_TOOLS.import.pro),
      freeChecks: count(FREE_TOOLS.check.free),
      proChecks: count(FREE_TOOLS.check.pro),
    }),
  ].join(" ");
}

function creditFaq(t: PricingMessages, format: Format): FaqItem {
  const credit = creditCopy(t.credit, format);
  return {
    question: t.faq.credit.question,
    answer: fmt(t.faq.credit.answer, {
      pro: PLANS.pro.name,
      min: usd(format, TOPUP_LIMITS.minUsd),
      maxUsd: usd(format, TOPUP_LIMITS.maxUsd),
      buys: credit.buysSentence(1),
      prices: credit.priceList(),
      balance: usd(format, TOPUP_LIMITS.maxBalanceUsd),
    }),
  };
}

// The pricing page's billing questions; the credit one is added only while credit is on sale.
export function billingFaq(
  t: PricingMessages,
  format: Format,
  href: Localize,
  credit = false,
): FaqItem[] {
  const faq = t.faq;
  const count = format.number;
  const answers: Record<(typeof ORDER)[number], ReactNode> = {
    free: fmt(faq.free.answer, {
      fix: count(PLANS.free.limits.fix),
      tailor: count(PLANS.free.limits.tailor),
      resumes: format.plural(t.copy.resumes, resumeLimit("free")),
      matches: count(FREE_JOB_MATCHES),
      applications: format.plural(t.copy.trackedApplications, applicationLimit("free")),
      proResumes: count(resumeLimit("pro")),
    }),
    payments: fmt(faq.payments.answer, {
      merchant: MERCHANT.name,
      prefix: MERCHANT.statementPrefix,
    }),
    tax: faq.tax.answer,
    cancel: faq.cancel.answer,
    refund: rich(
      faq.refund.answer,
      {
        link: (chunk, index) => (
          <TextLink href={index === 0 ? MERCHANT.buyerTermsUrl : href(ROUTES.refunds)}>
            {chunk}
          </TextLink>
        ),
      },
      { merchant: MERCHANT.name },
    ),
    limits: limitsAnswer(t, format),
    switch: faq.switch.answer,
    cancelled: faq.cancelled.answer,
  };
  const items = ORDER.map((key) => ({ question: faq[key].question, answer: answers[key] }));
  return credit ? [...items, creditFaq(t, format)] : items;
}
