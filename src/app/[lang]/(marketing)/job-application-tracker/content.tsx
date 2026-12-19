import { applicationLimit } from "@/config/plans";
import type { Format } from "@/i18n/intl";
import en from "@/i18n/messages/en/product";
import {
  AFTER_INTERVIEW_BUSINESS_DAYS,
  FOLLOW_UP_DAYS,
  SNOOZE_DAYS,
} from "@/lib/applications/follow-up";
import { MIN_FOR_RATE } from "@/lib/applications/stats";
import type { FeatureContent } from "../_components/feature-page";
import type { PriceCopy } from "../_components/price-copy";
import { faqItems, noteList, PLAN_NAMES, type ProductMessages } from "../_components/product-copy";

// The plan limits the page and its plan note quote.
export function trackerLimits(t: ProductMessages["tracker"], format: Format) {
  return {
    ...PLAN_NAMES,
    freeApplications: format.plural(t.applications, applicationLimit("free")),
    proApplications: format.number(applicationLimit("pro")),
  };
}

export function trackerContent(
  t: ProductMessages["tracker"],
  format: Format,
  prices: PriceCopy,
): FeatureContent {
  const values = {
    ...trackerLimits(t, format),
    price: prices.planPrice("pro", "month"),
    followUp: format.number(FOLLOW_UP_DAYS.default),
    snooze: format.number(SNOOZE_DAYS),
    afterInterview: format.number(AFTER_INTERVIEW_BUSINESS_DAYS),
    minForRate: format.number(MIN_FOR_RATE),
  };
  return {
    intro: t.intro,
    featuresTitle: t.featuresTitle,
    features: noteList(en.tracker.features, t.features, values),
    steps: noteList(en.tracker.steps, t.steps, values),
    faq: faqItems(en.tracker.faq, t.faq, values),
  };
}
