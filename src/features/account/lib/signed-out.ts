import { FIRST_MONTH } from "@/config/plans";
import { devAuthActive } from "@/features/auth/lib/dev-mode";
import { billingOffer, offeredIntervals, trialOffered } from "@/features/billing/lib/intervals";
import { billingMode } from "@/features/billing/lib/mode";
import type { MeResponse } from "@/lib/api/types";
import { supabaseConfig } from "@/lib/env";

// GET /api/me's answer for everybody who is signed out: only this deployment's settings. The light pages carry it
// (src/lean/app/server.tsx), so a visitor without an account never asks for it.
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
      trial: trialOffered(),
      ...(firstMonth ? { firstMonth } : {}),
    },
    auth: { mode: devAuthActive() ? "dev" : supabaseConfig() ? "supabase" : "off" },
  };
}
