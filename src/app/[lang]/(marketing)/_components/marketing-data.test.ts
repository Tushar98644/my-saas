import { describe, expect, it } from "vitest";
import {
  BILLING_INTERVALS,
  FEATURES,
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
  PLAN_ORDER,
  plansOnSale,
  proTools as proToolsIn,
  quotaLine as quotaLineIn,
} from "./plan-features";
import { usd } from "./price-copy";
import { demoChecks } from "./recruiter-demo-data";

const EN = englishMessages().pricing;
const FORMAT = formatFor("en");
const planCopy = (plan: PlanId, period?: AllowancePeriod) => planCopyIn(EN, FORMAT, plan, period);
const proTools = () => proToolsIn(EN, FORMAT);
const quotaLine = (plan: PlanId, period: AllowancePeriod) => quotaLineIn(EN, FORMAT, plan, period);
const limitLine = (plan: PlanId, feature: Feature, period?: AllowancePeriod) =>
  limitLineIn(EN, FORMAT, plan, feature, period);
const formatUsd = (amount: number) => usd(FORMAT, amount);

describe("plan copy", () => {
  it("lists Free, then Pro, then Max", () => {
    expect(PLAN_ORDER).toEqual(["free", "pro", "max"]);
  });

  it("gives every card 5 or 6 outcomes, with the numbers in one quota line", () => {
    for (const plan of PLAN_ORDER) {
      const { features } = planCopy(plan);
      expect(features.length).toBeGreaterThanOrEqual(5);
      expect(features.length).toBeLessThanOrEqual(6);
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
      ...proTools(),
      "Otto tailors your resume to each job and writes cover letters",
    ]);
    expect(proTools()[1]).toBe(
      "Fill with Otto fills in application forms, and Draft with Otto writes the answers",
    );
    expect(proTools().join(" ")).toMatch(/All 6 formats, up to 25 resumes and Word downloads/);
    expect(proTools()[0]).toMatch(/^Every match from [0-9,]+\+ open jobs/);
    expect(proTools().join(" ")).toMatch(/Your tracker updates itself from your job emails/);
    expect(proTools().join(" ")).not.toMatch(/every application/i);
    expect(proTools().join(" ")).toMatch(/Share links to your resume/);
    expect(planCopy("pro", "month").lead).toBe("Everything in Free, plus:");
  });

  it("writes Pro's and Max's quota lines from PLANS", () => {
    expect(planCopy("pro").quota).toBe(
      `${PLANS.pro.limits.tailor} tailored versions · ${PLANS.pro.limits.letter} letters and messages · ${PLANS.pro.limits.fix} line fixes a month`,
    );
    expect(planCopy("max").quota).toBe(
      "300 tailored versions · 300 letters and messages · 2,000 line fixes a month",
    );
    expect(planCopy("max").quota).not.toMatch(/week/);
  });

  it("says how much more Max gives, worked out from PLANS", () => {
    expect(planCopy("max", "month").lead).toBe("Everything in Pro, with more:");
    expect(planCopy("max").features).toEqual([
      "Twice the tailored versions",
      "Twice the cover letters and outreach",
      "Over twice the line fixes",
      "3 times the uploads read by AI",
      "3 times the drafts from your notes and GitHub",
      "Up to 50 resumes and 2,000 tracked applications",
    ]);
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

  it("shows Free plus each paid plan that is on sale", () => {
    expect(plansOnSale({ pro: ["month"], max: ["month", "year"] })).toEqual(["free", "pro", "max"]);
    expect(plansOnSale({ pro: ["month"], max: [] })).toEqual(["free", "pro"]);
  });

  it("has no weekly plans or prices", () => {
    expect(BILLING_INTERVALS).toEqual(["month", "year"]);
    for (const plan of PLAN_ORDER) expect(Object.keys(PLANS[plan])).not.toContain("weeklyLimits");
    expect(Object.keys(PRICES_USD.pro)).toEqual(["month", "year"]);
    expect(Object.keys(PRICES_USD.max)).toEqual(["month", "year"]);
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
      github: 0,
    });
    for (const feature of FEATURES) {
      expect(PRO_TRIAL.limits[feature]).toBeGreaterThan(PLANS.free.limits[feature]);
      expect(PLANS.pro.limits[feature]).toBeGreaterThan(PRO_TRIAL.limits[feature]);
      expect(PLANS.max.limits[feature]).toBeGreaterThan(PLANS.pro.limits[feature]);
    }
  });

  it("formats USD without stray cents", () => {
    expect(formatUsd(12)).toBe("$12");
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(12.5)).toBe("$12.50");
    expect(formatUsd(PLANS.pro.priceUsd)).toBe(`$${PLANS.pro.priceUsd}`);
  });
});

describe("recruiter demo", () => {
  const DEMO_CHECKS = demoChecks(englishMessages().home.how.checks.items);

  it("orders checks like a real report: fail, warn, pass", () => {
    expect(DEMO_CHECKS.map((check) => check.status)).toEqual(["fail", "warn", "pass"]);
  });
});
