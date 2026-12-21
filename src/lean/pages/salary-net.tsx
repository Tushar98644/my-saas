/** @jsxImportSource @/lean */
// Brazil's salário líquido calculator (/pt-br/salary-to-hourly-calculator/calculadora-salario-liquido) as plain
// HTML: gross to net pay with the 2026 INSS and income tax tables (src/features/salaries/lib/br-net.ts), a worked example, a
// table of common salaries linking their monthly pages, and the tables themselves. Portuguese only, written to
// public/_l/p by scripts/site-build/lean-build.ts beside the salary amount pages; src/lean/client/br-net.ts runs the form.
import { SEO_PATHS } from "@/content/paths";
import { money, payNumber } from "@/features/salaries/lib/amount-copy";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import { LABOR_KINDS } from "@/features/salaries/lib/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/features/salaries/lib/br-labor-words";
import {
  brNet2026,
  INSS_2026,
  INSS_CEILING_2026,
  inss2026,
  IRRF_2026,
  IRRF_DEPENDENT_2026,
  IRRF_REDUCTION_2026 as REDUCTION,
  IRRF_SIMPLIFIED_2026,
} from "@/features/salaries/lib/br-net";
import { BR_NET_SLUG, BR_NET_WORDS as w } from "@/features/salaries/lib/br-net-words";
import { fmt } from "@/i18n/fmt";
import type { LeanAssets } from "../assets";
import {
  bandNames,
  each,
  Halves,
  percentIn,
  renderCalculator,
  Steps,
  WideTable,
} from "./salary-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";

const LOCALE = "pt-BR";
const brl = (value: number) => money(value, LOCALE, true);
const whole = (value: number) => money(value, LOCALE, false);
const percent = percentIn(LOCALE, 1);

// The example salary, and the salaries the table lists after the 2026 minimum wage (Decreto 12.797/2025), each one a
// monthly amount page (src/features/salaries/lib/amounts.ts).
const EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [
  2_000, 2_500, 3_000, 3_500, 4_000, 4_500, 5_000, 5_500, 6_000, 7_000, 8_000, 9_000, 10_000,
];

export function renderSalaryNet(assets: LeanAssets): Promise<string> {
  const { irrf, ...pay } = brNet2026({ gross: EXAMPLE });
  const { notes, form } = w;
  const [band1, band2] = INSS_2026;
  const reduction = {
    ...each(brl, { ...REDUCTION, from: REDUCTION.exemptUpTo + 0.01 }),
    slope: new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 6 }).format(REDUCTION.slope),
  };
  const values = {
    ...reduction,
    exempt: whole(REDUCTION.exemptUpTo),
    ...each(brl, {
      inss: pay.inss,
      net: pay.net,
      tax: irrf.tax,
      base: irrf.base,
      simplified: IRRF_SIMPLIFIED_2026,
      dependent: IRRF_DEPENDENT_2026,
      irExempt: IRRF_2026[0].upTo,
      ceiling: INSS_CEILING_2026,
      max: inss2026(INSS_CEILING_2026),
      band1: band1.upTo,
      band2: band2.upTo - band1.upTo,
      band3: EXAMPLE - band2.upTo,
    }),
    gross: whole(EXAMPLE),
  };
  // Under the result: which deduction the tax used, and what the 2026 reduction did to it.
  const note = [irrf.deduction === "simplified" ? notes.simplified : notes.legal];
  if (irrf.reduction > 0) note.push(irrf.tax === 0 ? notes.zeroed : notes.reduced);
  const { deducted, base, table, reduction: off } = irrf;
  const inssBands = bandNames(INSS_2026, w, brl, 0.01);
  const irrfBands = bandNames(IRRF_2026, w, brl, 0.01);

  return renderCalculator({
    locale: LOCALE,
    path: payAmountPath(BR_NET_SLUG),
    assets,
    script: assets.scripts.brNet,
    words: w,
    values,
    form: {
      id: "sl",
      says: {
        e: form.empty,
        s: notes.simplified,
        l: notes.legal,
        z: notes.zeroed,
        r: notes.reduced,
      },
      title: form.title,
      fields: [
        { name: "b", label: form.gross, value: payNumber(EXAMPLE, LOCALE) },
        { name: "d", label: form.dependents, type: "int", max: 20, value: "0" },
        { name: "o", label: form.other, placeholder: "0", hint: "wh" },
      ],
      hint: form.otherHint,
      result: form.result,
      labels: w.rows,
      rows: each(brl, {
        gross: pay.gross,
        inss: pay.inss,
        irrf: irrf.tax,
        other: pay.other,
        net: pay.net,
      }),
      note: fmt(note.join(" "), each(brl, { deducted, base, table, reduction: off })),
    },
    sections: (href) => [
      <WideTable
        title={w.tableTitle}
        intro={w.tableIntro}
        head={w.tableHead}
        rows={[MINIMUM_WAGE, ...SALARIES].map((gross) => {
          const { inss, irrf, net } = brNet2026({ gross });
          const salary = whole(gross);
          return [
            <a href={href(payAmountPath(`${gross}-a-month`))}>
              {gross === MINIMUM_WAGE ? fmt(w.minimum, { salary }) : salary}
            </a>,
            brl(inss),
            brl(irrf.tax),
            brl(net),
          ];
        })}
      />,
      <Halves
        halves={[
          {
            title: w.inssTitle,
            text: fmt(w.inssIntro, values),
            table: {
              head: w.inssHead,
              rows: INSS_2026.map(({ rate }, i) => [inssBands[i], percent(rate)]),
            },
          },
          {
            title: w.irrfTitle,
            text: fmt(w.irrfIntro, values),
            table: {
              head: w.irrfHead,
              rows: IRRF_2026.map(({ rate, deduct }, i) => [
                irrfBands[i],
                rate ? percent(rate) : w.exempt,
                deduct ? brl(deduct) : "0",
              ]),
            },
          },
        ]}
      />,
      <Steps title={w.reductionTitle} items={w.reduction} values={reduction} plain />,
    ],
    links: [
      [SEO_PATHS.salaryCalculator, w.hubLink],
      [payAmountPath(SALARY_WEEK_SLUG), w.weekLink],
      ...LABOR_KINDS.map(
        (kind) => [payAmountPath(BR_LABOR_SLUG[kind]), BR_LABOR_WORDS[kind].link] as const,
      ),
    ],
  });
}
