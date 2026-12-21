import { currentPlan, meSnapshot } from "@/features/account/components/use-me";
import { planIncludes, type PlanId, type Usage } from "@/config/plans";

// Free tailors only when its allowance has room; a plan that can't be read leaves the decision to the server.
export function canTailor(plan: PlanId | null, allowance: Usage | null | undefined): boolean {
  if (plan === null) return true;
  // Free has a monthly allowance (2 since 2026-12-16), so it decides there; paid plans tailor on the plan alone.
  if (plan !== "free" && planIncludes(plan, "tailor")) return true;
  return allowance != null && allowance.used < allowance.limit;
}

export async function tailorIncluded(): Promise<boolean> {
  const plan = await currentPlan();
  return canTailor(plan, meSnapshot().me?.usage?.tailor);
}
