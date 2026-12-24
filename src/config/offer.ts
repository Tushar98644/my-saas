import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { fmt } from "@/i18n/fmt";
import { FIRST_MONTH, PRO_FROM_USD } from "./plans";

export const dollars = (format: Format, usd: number) =>
  format.currency(usd, "USD", { trailingZeroDisplay: "stripIfInteger" });

export const proOffer = (
  format: Format,
  nav: Messages["boardFrame"]["nav"],
  firstMonth: boolean,
) =>
  firstMonth
    ? fmt(nav.firstMonth, { price: dollars(format, FIRST_MONTH.priceUsd) })
    : fmt(nav.proFrom, { price: dollars(format, PRO_FROM_USD) });
