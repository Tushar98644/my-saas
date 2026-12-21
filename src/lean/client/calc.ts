// The salary calculator on lean pages (src/lean/pages/salary-amount.tsx, salary-hub.tsx), bundled by
// scripts/site-build/lean-build.ts into public/_l/a/calc.<hash>.js. The sums are src/features/salaries/lib/convert.ts; its words come from
// the page: the row labels from data-l (the hub) or the pay list (an amount page), the invalid and note sentences
// from data- attributes, and the empty one from data-e or the result the page prints before the script runs.
// Brazil's pages add the CLT's hourly and monthly pay on the chosen week's divisor (select j, row labels in data-c,
// src/features/salaries/lib/clt.ts); Spain's add a year paid in 14 (data-p).
import { fmt } from "@/i18n/fmt";
import { isLocale } from "@/i18n/config";
import {
  DEFAULT_SCHEDULE,
  PAY_PERIODS,
  payIn,
  SCHEDULE_LIMITS,
  validSchedule,
  type PayPeriod,
  type WorkSchedule,
} from "@/features/salaries/lib/convert";
import { payLocaleTag } from "@/features/salaries/lib/locale-tag";
import { decimalMarkOf, parseAmount } from "@/features/salaries/lib/parse-amount";

const SCHEDULE_FIELDS = { h: "hoursPerWeek", d: "daysPerWeek", w: "weeksPerYear" } as const;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function startCalculator(form: HTMLFormElement): void {
  const lang = document.documentElement.lang;
  const tag = isLocale(lang) ? payLocaleTag(lang) : "en-US";
  const decimal = decimalMarkOf(tag);
  const labels =
    form.dataset.l?.split("|") ??
    [...document.querySelectorAll(".pl dt:not([data-p])")].map((node) => node.textContent ?? "");
  const output = form.querySelector("output");
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
  const amount = field("a");
  const period = form.elements.namedItem("p") as HTMLSelectElement | null;
  const currency = form.elements.namedItem("c") as HTMLSelectElement | null;
  const week = form.elements.namedItem("j") as HTMLSelectElement | null;
  if (!output || !amount || !period || !currency) return;
  const empty = form.dataset.e ?? output.textContent ?? "";
  // The page leaves these out of its HTML: a number pad and the limits apply once the sums can run.
  amount.inputMode = "decimal";
  amount.autocomplete = "off";
  for (const [name, key] of Object.entries(SCHEDULE_FIELDS)) {
    const input = field(name);
    if (!input) continue;
    input.type = "number";
    input.inputMode = "decimal";
    input.min = String(SCHEDULE_LIMITS[key].min);
    input.max = String(SCHEDULE_LIMITS[key].max);
    input.step = "any";
  }
  const numbers = new Map<string, Intl.NumberFormat>();
  const formatter = (options: Intl.NumberFormatOptions) => {
    const key = JSON.stringify(options);
    let made = numbers.get(key);
    if (!made) numbers.set(key, (made = new Intl.NumberFormat(tag, options)));
    return made;
  };

  const render = () => {
    const schedule = Object.fromEntries(
      Object.entries(SCHEDULE_FIELDS).map(([name, key]) => [key, Number(field(name)?.value)]),
    ) as WorkSchedule;
    const scheduleOk = validSchedule(schedule);
    for (const [name, key] of Object.entries(SCHEDULE_FIELDS)) {
      const input = field(name);
      const own = validSchedule({ ...DEFAULT_SCHEDULE, [key]: schedule[key] });
      if (!input) continue;
      if (!scheduleOk && !own) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    const value = parseAmount(amount.value, decimal);
    const from = (PAY_PERIODS[period.selectedIndex] ?? "year") as PayPeriod;
    if (!scheduleOk) {
      output.replaceChildren(element("p", form.dataset.i, "x"));
      return;
    }
    if (value === null) {
      output.replaceChildren(element("p", empty, "e"));
      return;
    }
    const pay = payIn(value, from, schedule);
    const list = element("dl");
    const row = (label: string, amount: number, digits: number) => {
      const line = element("div");
      line.append(
        element("dt", label),
        element(
          "dd",
          formatter({
            style: "currency",
            currency: currency.value,
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
            useGrouping: "always",
          }).format(amount),
        ),
      );
      list.append(line);
    };
    PAY_PERIODS.forEach((key, index) => {
      row(labels[index] ?? key, pay[key], key === "hour" ? 2 : 0);
      if (key === "month" && form.dataset.p) row(form.dataset.p, pay.year / 14, 0);
    });
    if (week && form.dataset.c) {
      const divisor = Number(week.value);
      const month = from === "hour" ? value * divisor : pay.month;
      const [hourLabel = "", monthLabel = ""] = form.dataset.c.split("|");
      row(fmt(hourLabel, { divisor }), from === "hour" ? value : month / divisor, 2);
      row(fmt(monthLabel, { divisor }), month, 0);
    }
    const plain = formatter({});
    const note = fmt(form.dataset.n ?? "", {
      hours: plain.format(schedule.hoursPerWeek),
      weeks: plain.format(schedule.weeksPerYear),
    });
    output.replaceChildren(list, element("p", note));
  };

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const form = document.querySelector<HTMLFormElement>("form[data-n]");
  if (form) startCalculator(form);
}
