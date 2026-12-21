"use client";

import { useMe } from "@/features/account/components/use-me";
import { canTailor } from "@/features/tailor/components/tailor-access";

// Free can still hold invite-bonus tailors, so the allowance decides, not the plan alone.
export function useTailorLocked(): boolean {
  const { me } = useMe();
  if (!me?.user) return false;
  return !canTailor(me.user.plan, me.usage?.tailor);
}
