import type { Feature } from "@/config/plans";

export type CreditEntry = {
  at: number;
  kind: "added" | "spent" | "taken_back";
  cents: number;
  feature: Feature | null;
  count: number;
};
