// data-e nothing to show, -y seniority, -n no prima, -i art. 96, -f no ISR, -d the deadline.
import { fmt } from "@/i18n/fmt";
import { mxAguinaldo2026, mxFiniquito2026, type MxReason } from "@/features/salaries/lib/mx-labor";
import { parseAmount } from "@/features/salaries/lib/parse-amount";
import { runForm, written } from "./answer";

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

function days(text: string | undefined, fallback: number): number {
  const value = Number.parseInt(text ?? "", 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

const finiquito = document.querySelector<HTMLFormElement>("form#fq");
if (finiquito)
  runForm(finiquito, ({ m = "", s = "", e = "", r = "renuncia", t, p, v, a, q }) => {
    const monthly = parseAmount(m, ".");
    const reason = r as MxReason;
    const pay =
      monthly === null
        ? null
        : mxFiniquito2026({
            monthly,
            start: s,
            end: e,
            reason,
            twenty: t === "1",
            pending: days(p, 0),
            pendingVacation: days(v, 0),
            aguinaldoDays: days(a, 15),
            premium: days(q, 25) / 100,
          });
    if (!pay) return null;
    const { y = "", n = "" } = finiquito.dataset;
    const line = fmt(y, {
      years: pay.years,
      yearDays: pay.yearDays,
      vacationDays: pay.vacationDays,
      ...written(MXN, { daily: pay.daily, integrated: pay.integrated }),
    });
    return {
      rows: written(MXN, {
        ...pay.items,
        gross: pay.gross,
        tax: pay.tax,
        imss: pay.imss,
        net: pay.net,
      }),
      note: reason === "renuncia" && !pay.seniorityApplies ? `${line} ${n}` : line,
    };
  });

const aguinaldo = document.querySelector<HTMLFormElement>("form#ag");
if (aguinaldo)
  runForm(aguinaldo, ({ m = "", d, w }) => {
    const monthly = parseAmount(m, ".");
    if (monthly === null) return null;
    const { r = "", f = "", d: deadline = "" } = aguinaldo.dataset;
    const pay = mxAguinaldo2026({ monthly, days: days(d, 15), worked: days(w, 365) });
    const line = pay.isr > 0 ? fmt(r, { isr96: MXN.format(pay.isr96) }) : f;
    return { rows: written(MXN, { ...pay }), note: `${line} ${deadline}` };
  });
