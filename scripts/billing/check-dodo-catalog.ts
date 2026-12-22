// Read-only: checks the Dodo products, webhook endpoint and keys in the env against the app. bun --env-file=.env.dodo.local scripts/billing/check-dodo-catalog.ts
import { FIRST_MONTH } from "../../src/config/plans";
import {
  catalogConfig,
  runCatalogCheck,
  type CatalogCheck,
} from "../../src/features/billing/lib/dodo-catalog";
import { firstMonthProblems } from "../../src/features/billing/lib/first-month";
import { productId } from "../../src/features/billing/lib/intervals";
import { readPromo } from "../../src/features/billing/lib/promo";

// The first-month code (docs/first-month.md). While the switch is off, no code at all is fine.
async function firstMonthCheck(): Promise<CatalogCheck> {
  const promo = await readPromo(FIRST_MONTH.code);
  const state = FIRST_MONTH.on ? "on" : "off";
  const problems = firstMonthProblems(promo, productId("pro", "month") ?? "");
  if (problems.length === 0) {
    const price = `$${FIRST_MONTH.priceUsd}`;
    return {
      ok: true,
      message: `Code ${FIRST_MONTH.code}: first month ${price} (switch ${state})`,
    };
  }
  return {
    ok: !FIRST_MONTH.on && !promo,
    message: `Code ${FIRST_MONTH.code} (switch ${state}): ${problems.join("; ")}`,
  };
}

async function main() {
  const config = catalogConfig({ appUrl: process.env.DODO_SETUP_APP_URL });
  console.log(`Dodo Payments ${config.environment} mode catalog for ${config.appUrl}`);
  const checks = [...(await runCatalogCheck(config)), await firstMonthCheck()];
  for (const check of checks) console.log(`${check.ok ? "ok     " : "problem"}  ${check.message}`);
  const problems = checks.filter((check) => !check.ok).length;
  console.log(
    problems === 0
      ? "No problems."
      : `${problems} problem${problems === 1 ? "" : "s"}: fix ${problems === 1 ? "it" : "them"} and run this again.`,
  );
  process.exit(problems === 0 ? 0 : 1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "The check stopped before it finished.");
  process.exit(1);
});
