// Mexico's finiquito and aguinaldo calculators on their lean pages (src/lean/pages/salary-mx-labor.tsx), bundled by
// scripts/site-build/lean-build.ts. The sums are src/features/salaries/lib/mx-labor.ts; each page prints its example before the script runs,
// and the script rewrites each amount (dd[data-k]) and the note on every change. The notes come from the forms'
// data- attributes: data-e (nothing to show) on both; the finiquito's data-y (seniority) and data-n (no prima de
// antigüedad on a resignation); the aguinaldo's data-i (the art. 96 comparison), data-f (no ISR) and data-d (the
// deadline).
import { fmt } from "@/i18n/fmt";
import { mxAguinaldo2026, mxFiniquito2026, type MxReason } from "@/features/salaries/lib/mx-labor";
import { parseAmount } from "@/features/salaries/lib/parse-amount";

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

function field(form: HTMLFormElement, name: string): HTMLInputElement | HTMLSelectElement | null {
  return form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
}

// A whole number of days from a field, or its fallback when empty or not a number.
function days(form: HTMLFormElement, name: string, fallback: number): number {
  const value = Number.parseInt(field(form, name)?.value ?? "", 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function show(form: HTMLFormElement, amounts: Record<string, number> | null, note: string): void {
  for (const cell of form.querySelectorAll<HTMLElement>("dd[data-k]"))
    cell.textContent = amounts ? MXN.format(amounts[cell.dataset.k ?? ""] ?? 0) : "";
  const line = form.querySelector<HTMLElement>("output p");
  if (line) line.textContent = note;
}

export function startFiniquitoCalculator(form: HTMLFormElement): void {
  const words = form.dataset;
  const render = () => {
    const monthly = parseAmount(field(form, "m")?.value ?? "", ".");
    const reason = (field(form, "r")?.value ?? "renuncia") as MxReason;
    const pay =
      monthly === null
        ? null
        : mxFiniquito2026({
            monthly,
            start: field(form, "s")?.value ?? "",
            end: field(form, "e")?.value ?? "",
            reason,
            twenty: field(form, "t")?.value === "1",
            pending: days(form, "p", 0),
            pendingVacation: days(form, "v", 0),
            aguinaldoDays: days(form, "a", 15),
            premium: days(form, "q", 25) / 100,
          });
    if (!pay) return show(form, null, words.e ?? "");
    const line = fmt(words.y ?? "", {
      years: pay.years,
      yearDays: pay.yearDays,
      daily: MXN.format(pay.daily),
      integrated: MXN.format(pay.integrated),
      vacationDays: pay.vacationDays,
    });
    show(
      form,
      { ...pay.items, gross: pay.gross, tax: pay.tax, imss: pay.imss, net: pay.net },
      reason === "renuncia" && !pay.seniorityApplies ? `${line} ${words.n ?? ""}` : line,
    );
  };
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

export function startAguinaldoCalculator(form: HTMLFormElement): void {
  const words = form.dataset;
  const render = () => {
    const monthly = parseAmount(field(form, "m")?.value ?? "", ".");
    if (monthly === null) return show(form, null, words.e ?? "");
    const pay = mxAguinaldo2026({
      monthly,
      days: days(form, "d", 15),
      worked: days(form, "w", 365),
    });
    const line =
      pay.isr > 0 ? fmt(words.i ?? "", { isr96: MXN.format(pay.isr96) }) : (words.f ?? "");
    show(form, pay, `${line} ${words.d ?? ""}`);
  };
  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

if (typeof document !== "undefined") {
  const finiquito = document.querySelector<HTMLFormElement>("form#fq");
  if (finiquito) startFiniquitoCalculator(finiquito);
  const aguinaldo = document.querySelector<HTMLFormElement>("form#ag");
  if (aguinaldo) startAguinaldoCalculator(aguinaldo);
}
