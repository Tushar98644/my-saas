// An empty box answers for the amount it shows as its placeholder.
import { fmt } from "@/i18n/fmt";
import { isLocale } from "@/i18n/config";
import { currencySign } from "@/features/salaries/lib/currency-sign";
import type { PayPeriod } from "@/features/salaries/lib/convert";
import { payLocaleTag } from "@/features/salaries/lib/locale-tag";
import { decimalMarkOf, parseAmount } from "@/features/salaries/lib/parse-amount";
import { payAnswer, type PayWords } from "@/features/salaries/lib/pay-answer";
import { runForm, type Fields, type Shown } from "./answer";

const form = document.querySelector<HTMLFormElement>("form#pay");
const box = form?.querySelector<HTMLInputElement>("[name=a]");
if (form && box) {
  const lang = document.documentElement.lang;
  const tag = isLocale(lang) ? payLocaleTag(lang) : "en-US";
  const decimal = decimalMarkOf(tag);
  const { h = "", m = "", y = "", n: note = "", q = "" } = form.dataset;
  const [hour, year] = q.split(" ") as [PayWords["asks"]["hour"], PayWords["asks"]["year"]];
  const words: PayWords = { labels: { hour: h, month: m, year: y }, asks: { hour, year }, note };
  const named = [...form.querySelectorAll<HTMLElement>("[data-t]")];

  const sign = box.previousElementSibling;

  const read = (text: string) => parseAmount(text, decimal);

  const work = (fields: Fields): Shown => {
    const divisor = Number(fields.j) || undefined;
    for (const label of named)
      label.textContent = fmt(label.dataset.t ?? "", { divisor: divisor ?? "" });
    const schedule = {
      hoursPerWeek: Number(fields.h),
      daysPerWeek: Number(fields.d),
      weeksPerYear: Number(fields.w),
    };
    const example = (fields.a ?? "").trim() === "";
    const currency = fields.c ?? "USD";
    if (sign) sign.textContent = currencySign(currency);
    const amount = read(example ? box.placeholder : (fields.a ?? ""));
    if (amount === null) return null;
    const from = fields.p as PayPeriod;
    return { ...payAnswer({ amount, from, schedule, currency, tag, divisor }, words), example };
  };
  runForm(form, work, read);
}
