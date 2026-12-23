import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/fmt";
import { FIRST_MONTH, PRO_FROM_USD } from "./plans";

// In US dollars, written the reader's way: "$20", in German "20 $".
export const dollars = (format: Format, usd: number) =>
  format.currency(usd, "USD", { trailingZeroDisplay: "stripIfInteger" });

// The menus' link to the pricing page: "Pro from $6 a week", or "First month for $15" for people who can have it.
export const proOffer = (
  format: Format,
  nav: Messages["boardFrame"]["nav"],
  firstMonth: boolean,
) =>
  firstMonth
    ? fmt(nav.firstMonth, { price: dollars(format, FIRST_MONTH.priceUsd) })
    : fmt(nav.proFrom, { price: dollars(format, PRO_FROM_USD) });
