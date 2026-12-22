/** @jsxImportSource @/lean */
// Mexico's finiquito and aguinaldo calculators (/es/salary-to-hourly-calculator/calculadora-finiquito-mexico and
// /es/…/calculadora-aguinaldo-mexico) as plain HTML: the Ley Federal del Trabajo's amounts and the ISR withheld in
// 2026 (src/features/salaries/lib/mx-labor.ts), a worked example, the rules and sources. Spanish only, in pesos, written to
// public/_l/p by scripts/site-build/lean-build.ts; src/lean/client/mx-labor.ts runs both forms.
import { SEO_PATHS } from "@/content/paths";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import {
  AGUINALDO_EXAMPLE,
  AGUINALDO_EXEMPT_2026,
  FINIQUITO_EXAMPLE as EXAMPLE,
  mxAguinaldo2026,
  mxFiniquito2026,
  PREMIUM_EXEMPT_2026,
  SENIORITY_CAP_2026,
  SEPARATION_EXEMPT_2026,
  tariff2026,
  vacationDays,
  type FiniquitoInput,
} from "@/features/salaries/lib/mx-labor";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
  MX_LABOR_LINKS,
  MX_LABOR_SOURCES,
} from "@/features/salaries/lib/mx-labor-words";
import {
  MINIMUM_WAGE_DAY_2026,
  MINIMUM_WAGE_MONTH_2026,
  MONTH_DAYS,
  UMA_DAY_2026,
} from "@/features/salaries/lib/mx-net";
import { MX_NET_SLUG } from "@/features/salaries/lib/mx-net-words";
import { fmt } from "@/i18n/fmt";
import type { LeanAssets } from "../assets";
import {
  each,
  Halves,
  mxn,
  mxnWhole,
  percentIn,
  renderCalculator,
  WideTable,
} from "./salary-parts";

const AGUINALDO_SALARIES = [10_000, 12_000, 15_000, 20_000, 25_000, 30_000, 40_000, 50_000, 80_000];

const isoDay = (iso: string) => iso.split("-").reverse().join("/");

function finiquito(input: Partial<FiniquitoInput>) {
  const pay = mxFiniquito2026({ ...EXAMPLE, ...input });
  if (!pay) throw new Error("finiquito example: invalid dates");
  const { items, gross, tax, imss, net } = pay;
  return { ...pay, amounts: each(mxn, { ...items, gross, tax, imss, net }) };
}

// The other calculator of the two, then the sueldo neto calculator and the hub.
const linksTo = (slug: string, text: string) =>
  [
    [payAmountPath(slug), text],
    [payAmountPath(MX_NET_SLUG), MX_LABOR_LINKS.net],
    [SEO_PATHS.salaryCalculator, MX_LABOR_LINKS.hub],
  ] as const;

export function renderSalaryMxFiniquito(assets: LeanAssets): Promise<string> {
  const w = MX_FINIQUITO_WORDS;
  const { form, notes, isrRows, isrUma } = w;
  const pay = finiquito({});
  const resign = finiquito({ reason: "renuncia" });
  // The form opens without the 20 días por año: the law gives them only in some dismissals (art. 49-52), so the
  // reader adds them; the worked example below still shows them (owner's call, 2026-12-16).
  const shown = finiquito({ twenty: false });
  const { years, yearDays, vacationDays: days, aguinaldoShare, exemptYears } = pay;
  const exempt = each(mxn, {
    aguinaldo: AGUINALDO_EXEMPT_2026,
    premium: PREMIUM_EXEMPT_2026,
    separation: SEPARATION_EXEMPT_2026,
  });
  const values = {
    ...pay.amounts,
    ...each(mxn, {
      daily: pay.daily,
      integrated: pay.integrated,
      seniorityBase: pay.seniorityBase,
      cap: SENIORITY_CAP_2026,
      exemptAguinaldo: pay.exempt.aguinaldo,
      exemptPremium: pay.exempt.premium,
      exemptSeparation: pay.exempt.separation,
      resignGross: resign.gross,
      resignNet: resign.net,
      uma: UMA_DAY_2026,
      minimumDay: MINIMUM_WAGE_DAY_2026,
    }),
    ...{ years, yearDays, vacationDays: days, aguinaldoShare, exemptYears },
    monthly: mxnWhole(EXAMPLE.monthly),
    start: isoDay(EXAMPLE.start),
    end: isoDay(EXAMPLE.end),
    pending: EXAMPLE.pending ?? 0,
    exact: new Intl.NumberFormat("es-MX", { maximumFractionDigits: 4 }).format(pay.exact),
    exemptAguinaldoMax: exempt.aguinaldo,
    exemptPremiumMax: exempt.premium,
    exemptSeparationMax: exempt.separation,
  };
  const int = (name: string, label: string, value: number, min: number, max: number) =>
    ({ name, label, type: "int", value: String(value), min, max }) as const;

  return renderCalculator({
    locale: "es",
    path: payAmountPath(MX_FINIQUITO_SLUG),
    assets,
    script: assets.scripts.mxLabor,
    words: { ...w, sources: Object.values(MX_LABOR_SOURCES) },
    values,
    metaValues: each(mxnWhole, { monthly: EXAMPLE.monthly, net: pay.net }),
    form: {
      id: "fq",
      says: { e: form.empty, order: form.order, y: notes.years, n: notes.noSeniority },
      name: form.title,
      fields: [
        { name: "m", label: form.monthly, value: EXAMPLE.monthly.toLocaleString("es-MX") },
        { name: "s", label: form.start, type: "date", value: EXAMPLE.start },
        { name: "e", label: form.end, type: "date", value: EXAMPLE.end },
        {
          name: "r",
          label: form.reason,
          type: "select",
          value: EXAMPLE.reason,
          options: Object.entries(form.reasons),
        },
        {
          name: "t",
          label: form.twenty,
          type: "select",
          value: "0",
          options: [
            ["0", form.twentyOptions.no],
            ["1", form.twentyOptions.yes],
          ],
        },
        int("p", form.pending, EXAMPLE.pending ?? 0, 0, 60),
        int("v", form.pendingVacation, 0, 0, 200),
        int("a", form.aguinaldoDays, 15, 15, 90),
        int("q", form.premium, 25, 25, 200),
      ],
      main: "net",
      labels: w.rows,
      rows: shown.amounts,
      note: fmt(notes.years, values),
    },
    sections: () => [
      <WideTable
        title={w.rulesTitle}
        intro={w.rulesIntro}
        head={w.rulesHead}
        rows={w.rules.map(({ item, resign, fired, law }) => [item, resign, fired, law])}
        text
      />,
      <Halves
        halves={[
          {
            title: w.vacationTitle,
            text: w.vacationIntro,
            table: {
              head: w.vacationHead,
              rows: w.vacationRows.map((row) => [row.years, vacationDays(row.year)]),
            },
          },
          {
            title: w.isrTitle,
            text: fmt(w.isrIntro, values),
            table: {
              head: w.isrHead,
              rows: [
                [isrRows.aguinaldo, isrUma.aguinaldo, exempt.aguinaldo],
                [isrRows.premium, isrUma.premium, exempt.premium],
                [
                  isrRows.separation,
                  isrUma.separation,
                  fmt(w.isrYear, { amount: exempt.separation }),
                ],
              ],
            },
            notes: [w.isrMethod, w.limits],
          },
        ]}
      />,
    ],
    links: linksTo(MX_AGUINALDO_SLUG, MX_LABOR_LINKS.aguinaldo),
  });
}

export function renderSalaryMxAguinaldo(assets: LeanAssets): Promise<string> {
  const w = MX_AGUINALDO_WORDS;
  const { form } = w;
  const { lft, lisr, rlisr, uma, minimum, profedet } = MX_LABOR_SOURCES;
  const { daily, gross, exempt, taxed, isr, isr96, net } = mxAguinaldo2026({
    monthly: AGUINALDO_EXAMPLE,
  });
  const half = mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE, worked: 182 });
  const month = (taxed / 365) * MONTH_DAYS;
  const extra = tariff2026(AGUINALDO_EXAMPLE + month) - tariff2026(AGUINALDO_EXAMPLE);
  const amounts = each(mxn, { daily, gross, exempt, taxed, isr, net });
  const values = {
    ...amounts,
    ...each(mxn, {
      exempt: AGUINALDO_EXEMPT_2026,
      month,
      extra,
      isr96,
      halfGross: half.gross,
      halfNet: half.net,
      umaDay: UMA_DAY_2026,
      uma: UMA_DAY_2026,
    }),
    monthly: mxnWhole(AGUINALDO_EXAMPLE),
    rate: percentIn("es-MX", 2)(extra / month),
  };

  return renderCalculator({
    locale: "es",
    path: payAmountPath(MX_AGUINALDO_SLUG),
    assets,
    script: assets.scripts.mxLabor,
    words: { ...w, sources: [lft, lisr, rlisr, uma, minimum, profedet] },
    values,
    form: {
      id: "ag",
      says: { e: form.empty, r: w.notes.isr96, f: fmt(w.notes.free, values), d: w.deadline },
      name: form.title,
      fields: [
        { name: "m", label: form.monthly, value: AGUINALDO_EXAMPLE.toLocaleString("es-MX") },
        { name: "d", label: form.days, type: "int", min: 15, max: 90, value: "15" },
        { name: "w", label: form.worked, type: "int", min: 1, max: 365, value: "365" },
      ],
      main: "net",
      labels: w.rows,
      rows: amounts,
      // The art. 96 comparison, or why nothing is withheld, and the deadline.
      note: `${fmt(isr > 0 ? w.notes.isr96 : w.notes.free, values)} ${w.deadline}`,
    },
    sections: () => [
      <WideTable
        title={w.tableTitle}
        intro={w.tableIntro}
        head={w.tableHead}
        rows={[MINIMUM_WAGE_MONTH_2026, ...AGUINALDO_SALARIES].map((monthly) => {
          const row = mxAguinaldo2026({ monthly });
          return [
            monthly === MINIMUM_WAGE_MONTH_2026
              ? fmt(w.minimum, { salary: mxn(monthly) })
              : mxnWhole(monthly),
            ...[row.gross, row.isr, row.net].map(mxn),
          ];
        })}
      />,
      <WideTable
        title={w.rulesTitle}
        intro={w.isrMethod}
        head={w.rulesHead}
        rows={w.rules.map(({ item, value, law }) => [item, fmt(value, values), law])}
        text
      />,
    ],
    links: linksTo(MX_FINIQUITO_SLUG, MX_LABOR_LINKS.finiquito),
  });
}
