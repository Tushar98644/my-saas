import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/fmt";
import { FIRST_MONTH, PRO_FROM_USD } from "./plans";

export const dollars = (n: number) => `$${n.toFixed(2).replace(".00", "")}`;

// The menus' link to the pricing page: "Pro from $6 a week", or "First month for $15" for people who can have it.
export const proOffer = (nav: Messages["boardFrame"]["nav"], firstMonth: boolean) =>
  firstMonth
    ? fmt(nav.firstMonth, { price: dollars(FIRST_MONTH.priceUsd) })
    : fmt(nav.proFrom, { price: dollars(PRO_FROM_USD) });
