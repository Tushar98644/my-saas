import { FIRST_MONTH, PLANS } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import { log } from "@/lib/log";
import { offeredIntervals } from "./intervals";
import { billingMode } from "./mode";
import { promoCovers, readPromo, type Promo } from "./promo";
import { neverPaid, type KnownBilling } from "./paid-before";

export function firstMonthShown(): boolean {
  return (
    FIRST_MONTH.on && billingMode() !== "disabled" && offeredIntervals("pro").includes("month")
  );
}

export async function firstMonthOpen(user: SessionUser, known?: KnownBilling): Promise<boolean> {
  return firstMonthShown() && (await neverPaid(user, known));
}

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

export async function firstMonthCode(product: string): Promise<string | null> {
  const promo = await readPromo(FIRST_MONTH.code);
  const problems = firstMonthProblems(promo, product);
  if (problems.length === 0) return FIRST_MONTH.code;
  log.error("billing.first_month_code", new Error(problems.join("; ")), {
    code: FIRST_MONTH.code,
  });
  return null;
}
