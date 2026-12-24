import { FIRST_MONTH } from "@/config/plans";
import { devAuthActive } from "@/features/auth/lib/dev-mode";
import { billingOffer, offeredIntervals } from "@/features/billing/lib/intervals";
import { billingMode } from "@/features/billing/lib/mode";
import type { MeResponse } from "@/lib/api/types";
import { supabaseConfig } from "@/lib/env";

export function signedOutMe(): Omit<MeResponse, "ok"> {
  const mode = billingMode();
  const firstMonth =
    FIRST_MONTH.on && mode !== "disabled" && offeredIntervals("pro").includes("month");
  return {
    user: null,
    usage: null,
    period: null,
    aiBudget: null,
    billing: {
      mode,
      offer: billingOffer(),
      ...(firstMonth ? { firstMonth } : {}),
    },
    auth: { mode: devAuthActive() ? "dev" : supabaseConfig() ? "supabase" : "off" },
  };
}
