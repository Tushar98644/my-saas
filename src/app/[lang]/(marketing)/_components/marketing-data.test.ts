import { describe, expect, it } from "vitest";
import {
  BILLING_INTERVALS,
  FEATURES,
  PLAN_ORDER,
  PLANS,
  PRICES_USD,
  PRO_TRIAL,
  type AllowancePeriod,
  type Feature,
  type PlanId,
} from "@/config/plans";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import {
  limitLine as limitLineIn,
  planCopy as planCopyIn,
  proTools as proToolsIn,
  quotaLine as quotaLineIn,
} from "./plan-features";
import { usd } from "./price-copy";

const EN = englishMessages().pricing;
const FORMAT = formatFor("en");
const planCopy = (plan: PlanId, period?: AllowancePeriod) => planCopyIn(EN, FORMAT, plan, period);
const proTools = () => proToolsIn(EN, FORMAT);
const quotaLine = (plan: PlanId, period: AllowancePeriod) => quotaLineIn(EN, FORMAT, plan, period);
const limitLine = (plan: PlanId, feature: Feature, period?: AllowancePeriod) =>
  limitLineIn(EN, FORMAT, plan, feature, period);
const formatUsd = (amount: number) => usd(FORMAT, amount);

describe("plan copy", () => {
  it("lists Free, then Pro", () => {
    expect(PLAN_ORDER).toEqual(["free", "pro"]);
  });

  it("gives every card 5 to 7 outcomes, with the numbers in one quota line", () => {
    for (const plan of PLAN_ORDER) {
      const { features } = planCopy(plan);
      expect(features.length).toBeGreaterThanOrEqual(5);
      expect(features.length).toBeLessThanOrEqual(7);
      expect(features.join(" ")).not.toMatch(
        /AI reads of an uploaded resume|Build with Otto drafts|GitHub project drafts/,
      );
    }
  });

  it("lists what Free has and puts the rest on Pro", () => {
    expect(planCopy("free").features).toEqual([
      "Your 5 closest job matches, found every day",
      "Your match on any job post, with Otto for Chrome",
      "Upload a resume and see what hiring software reads",
      "Otto fixes lines and tailors your resume to 2 jobs a month",
      "Download a clean PDF in Classic or Compact",
      "Track every application, with follow-up reminders",
    ]);
    expect(planCopy("free").quota).toBe(
      "1 resume · 3 line fixes · 2 tailored versions a month from Otto",
    );
    expect(planCopy("free").features.join(" ")).not.toMatch(/tracker|share|word|AI help/i);
    expect(planCopy("pro").features).toEqual([
      proTools()[0],
      "Otto tailors your resume to each job and writes cover letters",
      ...proTools().slice(1),
    ]);
    expect(proTools()[2]).toBe("The apply link on every job");
    expect(proTools()[1]).toBe(
      "Fill with Otto fills in application forms, and Draft with Otto writes the answers",
    );
    expect(proTools().join(" ")).toMatch(/All 6 formats, up to 25 resumes and Word downloads/);
    expect(proTools()[0]).toMatch(/^Every match from [0-9,]+\+ open jobs/);
    expect(proTools().join(" ")).not.toMatch(/job emails|share link/i);
    expect(proTools().join(" ")).not.toMatch(/every application/i);
    expect(planCopy("pro", "month").lead).toBe("Everything in Free, plus:");
  });

  it("writes Pro's quota line from PLANS", () => {
    expect(planCopy("pro").quota).toBe(
      `${PLANS.pro.limits.tailor} tailored versions · ${PLANS.pro.limits.letter} letters and messages · ${PLANS.pro.limits.fix} line fixes a month`,
    );
    expect(planCopy("pro").quota).not.toMatch(/week/);
  });

  it("writes the trial's allowance for the whole trial", () => {
    expect(quotaLine("pro", "trial")).toBe(
      `${PRO_TRIAL.limits.tailor} tailored versions · ${PRO_TRIAL.limits.letter} letters and messages · ${PRO_TRIAL.limits.fix} line fixes during the trial`,
    );
    expect(PRO_TRIAL).toMatchObject({ plan: "pro", interval: "month", days: 7, priceUsd: 1 });
    expect(planCopy("free", "trial")).toEqual(planCopy("free", "month"));
    expect(limitLine("free", "fix", "trial")).toBe("3 line fixes a month");
    expect(limitLine("pro", "tailor")).toBe("150 tailored versions a month");
  });

  it("sells Pro for 2 weeks, 1 month or 3 months, with no weekly or yearly plan", () => {
    expect(BILLING_INTERVALS).toEqual(["2week", "month", "3month"]);
    for (const plan of PLAN_ORDER) expect(Object.keys(PLANS[plan])).not.toContain("weeklyLimits");
    expect(Object.keys(PRICES_USD)).toEqual(["pro"]);
    expect(PRICES_USD.pro).toEqual({ "2week": 12, month: 20, "3month": 40 });
  });

  it("never claims unlimited use or fair use", () => {
    for (const plan of PLAN_ORDER) {
      for (const period of ["month", "trial"] as const) {
        const copy = planCopy(plan, period);
        for (const line of [copy.summary, copy.lead ?? "", copy.quota, ...copy.features]) {
          expect(line).not.toMatch(/unlimited|fair use/i);
        }
      }
    }
  });

  it("gives each plan more than the one below it, and Free a taste of line fixes and tailoring", () => {
    expect(PLANS.free.limits).toEqual({
      tailor: 2,
      letter: 0,
      fix: 3,
      import: 0,
      draft: 0,
    });
    for (const feature of FEATURES) {
      expect(PRO_TRIAL.limits[feature]).toBeGreaterThan(PLANS.free.limits[feature]);
      expect(PLANS.pro.limits[feature]).toBeGreaterThan(PRO_TRIAL.limits[feature]);
    }
  });

  it("formats USD without stray cents", () => {
    expect(formatUsd(12)).toBe("$12");
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(12.5)).toBe("$12.50");
    expect(formatUsd(PLANS.pro.priceUsd)).toBe(`$${PLANS.pro.priceUsd}`);
  });
});
