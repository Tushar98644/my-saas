/** @jsxImportSource @/lean */
// Mexico's sueldo neto calculator (/es/salary-to-hourly-calculator/calculadora-sueldo-neto-mexico) as plain HTML:
// monthly gross to net pay with the 2026 ISR tariff, the subsidio para el empleo and the worker's IMSS quotas
// (src/features/salaries/lib/mx-net.ts), a worked example, a table of common salaries and the tables themselves. Spanish only,
// in pesos, written to public/_l/p by scripts/site-build/lean-build.ts; src/lean/client/mx-net.ts runs the form.
import { SEO_PATHS } from "@/content/paths";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import { ES_NET_SLUG } from "@/features/salaries/lib/es-net-words";
import {
  MX_AGUINALDO_SLUG,
  MX_FINIQUITO_SLUG,
  MX_LABOR_LINKS,
} from "@/features/salaries/lib/mx-labor-words";
import {
  IMSS_2026,
  IMSS_RATE_2026,
  ISR_2026,
  MINIMUM_WAGE_DAY_2026,
  MINIMUM_WAGE_MONTH_2026,
  MONTH_DAYS,
  mxNet2026,
  SBC_FACTOR,
  SUBSIDY_2026,
  SUBSIDY_AMOUNT_2026,
  UMA_DAY_2026,
  UMA_MONTH_2026,
} from "@/features/salaries/lib/mx-net";
import { MX_NET_SLUG, MX_NET_WORDS as w } from "@/features/salaries/lib/mx-net-words";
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

const percent = percentIn("es-MX", 3);

// The example salary, and the monthly salaries the table lists after the 2026 minimum wage over a month.
const EXAMPLE = 10_000;
const SALARIES = [
  10_000, 12_000, 15_000, 18_000, 20_000, 25_000, 30_000, 35_000, 40_000, 50_000, 60_000, 80_000,
  100_000,
];
const IMSS_ITEMS = ["cash", "pensioners", "disability", "retirement"] as const;

export function renderSalaryMxNet(assets: LeanAssets): Promise<string> {
  const { imss, ...pay } = mxNet2026({ gross: EXAMPLE });
  const { form, notes } = w;
  const row = ISR_2026.findLast(({ from }) => EXAMPLE >= from) ?? ISR_2026[0];
  const amounts = each(mxn, {
    gross: pay.gross,
    isr: pay.isr,
    subsidy: pay.subsidy,
    tax: pay.tax,
    imss: imss.quota,
    net: pay.net,
  });
  const values = {
    ...amounts,
    ...each(mxn, {
      sbc: imss.sbc,
      daily: EXAMPLE / MONTH_DAYS,
      from: row.from,
      fixed: row.fixed,
      subsidy: SUBSIDY_AMOUNT_2026,
      subsidyUpTo: SUBSIDY_2026.upTo,
      uma: UMA_MONTH_2026,
      ceiling: IMSS_2026.ceiling * UMA_DAY_2026,
      excessFrom: IMSS_2026.excessFrom * UMA_DAY_2026,
      minimum: MINIMUM_WAGE_MONTH_2026,
      minimumDay: MINIMUM_WAGE_DAY_2026,
    }),
    ...each(percent, { imssRate: IMSS_RATE_2026, rate: row.rate }),
    gross: mxnWhole(EXAMPLE),
    factor: new Intl.NumberFormat("es-MX", { maximumFractionDigits: 4 }).format(SBC_FACTOR),
  };
  // The minimum wage's rule, or the SBC and the subsidio.
  const note = pay.minimum
    ? notes.minimum
    : `${notes.sbc}${pay.subsidy > 0 ? ` ${notes.subsidy}` : ""}`;

  return renderCalculator({
    locale: "es",
    path: payAmountPath(MX_NET_SLUG),
    assets,
    script: assets.scripts.mxNet,
    words: w,
    values,
    form: {
      id: "sm",
      says: { e: form.empty, m: fmt(notes.minimum, values), b: notes.sbc, s: notes.subsidy },
      title: form.title,
      fields: [{ name: "b", label: form.gross, value: EXAMPLE.toLocaleString("es-MX") }],
      result: form.result,
      labels: w.rows,
      rows: amounts,
      note: fmt(note, { ...values, subsidy: amounts.subsidy }),
    },
    sections: () => [
      <WideTable
        title={w.tableTitle}
        intro={w.tableIntro}
        head={w.tableHead}
        rows={[MINIMUM_WAGE_MONTH_2026, ...SALARIES].map((gross) => {
          const { tax, imss, net } = mxNet2026({ gross });
          const minimum = gross === MINIMUM_WAGE_MONTH_2026;
          return [
            minimum ? fmt(w.minimum, { salary: mxn(gross) }) : mxnWhole(gross),
            ...[tax, imss.quota, net].map(mxn),
          ];
        })}
      />,
      <WideTable
        title={w.isrTitle}
        intro={w.isrIntro}
        head={w.isrHead}
        rows={ISR_2026.map(({ from, fixed, rate }, i) => {
          const next = ISR_2026[i + 1];
          const to = next ? mxn(Math.round((next.from - 0.01) * 100) / 100) : w.onwards;
          return [mxn(from), to, mxn(fixed), percent(rate)];
        })}
      />,
      <Halves
        halves={[
          { title: w.subsidyTitle, text: fmt(w.subsidyText, values) },
          {
            title: w.imssTitle,
            text: fmt(w.imssIntro, values),
            table: {
              head: w.imssHead,
              rows: [
                [fmt(w.imssItems.excess, values), percent(IMSS_2026.excess)],
                ...IMSS_ITEMS.map((item) => [w.imssItems[item], percent(IMSS_2026[item])]),
              ],
            },
          },
        ]}
      />,
    ],
    links: [
      [SEO_PATHS.salaryCalculator, w.hubLink],
      [payAmountPath(ES_NET_SLUG), w.spainLink],
      [payAmountPath(MX_FINIQUITO_SLUG), MX_LABOR_LINKS.finiquito],
      [payAmountPath(MX_AGUINALDO_SLUG), MX_LABOR_LINKS.aguinaldo],
    ],
  });
}
