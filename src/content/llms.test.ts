import { describe, expect, it } from "vitest";
import {
  FREE_JOB_MATCHES,
  type BillingInterval,
  BILLING_INTERVALS,
  PLANS,
  PRICES_USD,
} from "@/config/plans";
import { FREE_PAGES } from "@/features/board/lib/page-door";
import { FREE_DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { ENABLED_LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { llmsTxt } from "./llms";
import { CHECK_IDS } from "./tools/resume-checker";

const BASE = "https://www.ottosensei.com";

describe.each(ENABLED_LOCALES)("the quotable answers in %s", (locale) => {
  const says = (text: string, ...numbers: number[]) => {
    for (const number of numbers) expect(text).toMatch(new RegExp(`(?<!\\d)${number}(?!\\d)`));
    expect(text).toContain("Otto");
  };
  const price = (interval: BillingInterval) => PRICES_USD.pro[interval];

  it("name the prices and limits of today's plans", async () => {
    const { free, fit } = (await loadMessages(locale, "boardHome")).browse.faq;
    const prices = BILLING_INTERVALS.map(price);
    says(free.a, FREE_PAGES, FREE_DAILY_JOBS.posts, ...prices);
    says(fit.a.replace("{count}", String(FREE_JOB_MATCHES)), FREE_JOB_MATCHES);
    says((await loadMessages(locale, "boardPricing")).lede, ...prices);
    says((await loadMessages(locale, "boardMeta")).jobs.description, price("week"));
    says((await loadMessages(locale, "boardMeta")).extension.description, price("week"));
    const { lede, features } = await loadMessages(locale, "boardExtension");
    says(lede, price("week"));
    says(features.draft.text, PLANS.pro.limits.answer);
    const { tailoring } = (await loadMessages(locale, "jobMatch")).faq;
    says(tailoring.answer, PLANS.free.limits.tailor, PLANS.pro.limits.tailor);
    says((await loadMessages(locale, "resumeChecker")).faq.looksAt.answer, CHECK_IDS.length);
  });
});

describe("llms.txt", () => {
  it("opens with what Otto Sensei is and costs, and stays short", () => {
    const text = llmsTxt(BASE);
    const [, , first = ""] = text.split("\n");
    for (const interval of BILLING_INTERVALS)
      expect(first).toContain(`$${PRICES_USD.pro[interval]}`);
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text.length).toBeLessThan(65_000);
  });
});
