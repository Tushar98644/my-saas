import type { Feature } from "@/config/plans";

export type CreditEntry = {
  at: number;
  kind: "added" | "spent" | "taken_back";
  cents: number;
  feature: Feature | null;
  count: number;
};

export const TOPUP_METADATA_KEY = "topup_id";
