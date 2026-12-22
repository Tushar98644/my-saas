import { FIRST_MONTH, PLANS } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import { log } from "@/lib/log";
import { offeredIntervals } from "./intervals";
import { billingMode } from "./mode";
import { promoCovers, readPromo, type Promo } from "./promo";
import { isTrialEligible, type KnownBilling } from "./trial";

// Pro's first month at FIRST_MONTH.priceUsd, then the monthly price (docs/first-month.md). A Dodo code takes the
// difference off the first payment only.

// Whether the pages show it at all: to everyone signed out, and to the accounts firstMonthOpen lets have it.
export function firstMonthShown(): boolean {
  return (
    FIRST_MONTH.on && billingMode() !== "disabled" && offeredIntervals("pro").includes("month")
  );
}

// Once per account: Free, and never billed here, under this email before either (the trial's own test, trial.ts).
export async function firstMonthOpen(user: SessionUser, known?: KnownBilling): Promise<boolean> {
  return firstMonthShown() && (await isTrialEligible(user, undefined, known));
}

// What stops the code from charging exactly the price shown; empty when it is right.
export function firstMonthProblems(promo: Promo | null, product: string): string[] {
  if (!promo) return [`Dodo has no usable code ${FIRST_MONTH.code}`];
  const problems: string[] = [];
  const full = PLANS.pro.priceUsd * 100;
  const { off } = promo;
  const cents =
    off === null
      ? 0
      : off.kind === "amount"
        ? off.cents
        : Math.min(Math.round((full * off.percent) / 100), off.capCents ?? Infinity);
  const wanted = full - FIRST_MONTH.priceUsd * 100;
  if (cents !== wanted) problems.push(`it takes off ${cents} cents, not ${wanted}`);
  if (promo.cycles !== 1) problems.push("its subscription cycle limit is not 1");
  if (promo.customers !== "new") problems.push("it is not for first-time customers only");
  if (!promoCovers(promo, product)) problems.push("it does not cover the 1 month product");
  return problems;
}

// The code to check out with, or null while Dodo's own copy doesn't match what the pages say.
export async function firstMonthCode(product: string): Promise<string | null> {
  const promo = await readPromo(FIRST_MONTH.code);
  const problems = firstMonthProblems(promo, product);
  if (problems.length === 0) return FIRST_MONTH.code;
  log.error("billing.first_month_code", new Error(problems.join("; ")), {
    code: FIRST_MONTH.code,
  });
  return null;
}
