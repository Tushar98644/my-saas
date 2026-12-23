"use client";

import { proOffer } from "@/config/offer";
import { useFirstMonth } from "@/features/billing/components/first-month";
import { useFormat, useMessages } from "@/i18n/client";

// The offer in a few words, for the menu.
export function useMenuOffer(): string {
  const { nav } = useMessages("boardFrame");
  return proOffer(useFormat(), nav, useFirstMonth());
}
