/** @jsxImportSource @/lean */
// Spain's sueldo neto calculator (/es/salary-to-hourly-calculator/calculadora-sueldo-neto) as plain HTML: gross to
// net pay with the 2026 Seguridad Social and IRPF withholding (src/features/salaries/lib/es-net.ts), a worked example, a table of
// common salaries linking their yearly pages, and the tables themselves. Spanish only, written to public/_l/p by
// scripts/site-build/lean-build.ts beside the salary amount pages; src/lean/client/es-net.ts runs the form.
import { SEO_PATHS } from "@/content/paths";
import { money, payNumber } from "@/features/salaries/lib/amount-copy";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import {
  CAP_2026,
  CHILD_MINIMUM_2026 as CHILD,
  esNet2026,
  EXEMPT_2026,
  IRPF_SCALE_2026,
  irpfScale2026,
  MANY_CHILDREN_2026,
  OTHER_EXPENSES_2026,
  PERSONAL_MINIMUM_2026,
  SOLIDARITY_2026,
  SS_MAX_BASE_2026,
  SS_RATE_2026,
  SS_RATES_2026,
  UNDER_THREE_2026,
  WORK_REDUCTION_2026,
} from "@/features/salaries/lib/es-net";
import { ES_NET_SLUG, ES_NET_WORDS as w } from "@/features/salaries/lib/es-net-words";
import { MX_NET_SLUG } from "@/features/salaries/lib/mx-net-words";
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

const LOCALE = "es";
const eur = (value: number) => money(value, LOCALE, true);
const whole = (value: number) => money(value, LOCALE, false);
const percent = percentIn("es-ES", 2);

// The example salary, and the salaries the table lists after the 2026 SMI (Real Decreto 126/2026, 17.094 € a year,
// which has no page of its own): yearly amounts that each have a page (src/features/salaries/lib/amounts.ts).
const EXAMPLE = 30_000;
const SMI_2026 = 17_094;
const SALARIES = [
  20_000, 22_000, 24_000, 25_000, 28_000, 30_000, 32_000, 35_000, 40_000, 45_000, 50_000, 60_000,
  70_000, 80_000, 100_000,
];
const SS_ITEMS = ["common", "unemployment", "training", "mei"] as const;

export function renderSalaryEsNet(assets: LeanAssets): Promise<string> {
  const { irpf, ...pay } = esNet2026({ gross: EXAMPLE });
  const { form, notes } = w;
  const [none, one, two] = EXEMPT_2026.other;
  const [first, second, third] = SOLIDARITY_2026;
  const amounts = each(eur, {
    gross: pay.gross,
    ss: pay.ss,
    irpf: irpf.tax,
    net: pay.net,
    month12: pay.month12,
    month14: pay.month14,
  });
  const values = {
    ...amounts,
    ...each(eur, {
      tax: irpf.tax,
      base: irpf.base,
      minimum: irpf.minimum,
      quota: irpf.quota,
      scaleBase: irpfScale2026(irpf.base),
      scaleMinimum: irpfScale2026(irpf.minimum),
      max: SS_MAX_BASE_2026,
      upTo: WORK_REDUCTION_2026.upTo,
      smiTax: esNet2026({ gross: SMI_2026 }).irpf.tax,
      b1: first.upTo,
      b2: second.upTo,
    }),
    ...each(whole, {
      gross: EXAMPLE,
      expenses: OTHER_EXPENSES_2026,
      full: WORK_REDUCTION_2026.full,
      fullUpTo: WORK_REDUCTION_2026.fullUpTo,
      many: MANY_CHILDREN_2026.amount,
      personal: PERSONAL_MINIMUM_2026,
      child1: CHILD[0],
      child2: CHILD[1],
      child3: CHILD[2],
      child4: CHILD[3],
      under3: UNDER_THREE_2026,
      capUpTo: CAP_2026.upTo,
      exempt: none,
      exempt1: one,
      exempt2: two,
      smi: SMI_2026,
      smiMonth: SMI_2026 / 14,
    }),
    ...each(percent, { ssRate: SS_RATE_2026, r1: first.rate, r2: second.rate, r3: third.rate }),
    rate: `${new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2 }).format(irpf.rate)}%`,
  };
  const bands = bandNames(IRPF_SCALE_2026, w, whole);

  return renderCalculator({
    locale: LOCALE,
    path: payAmountPath(ES_NET_SLUG),
    assets,
    script: assets.scripts.esNet,
    words: w,
    values,
    metaValues: each(whole, { gross: EXAMPLE, net: pay.net }),
    form: {
      id: "sn",
      says: { e: form.empty, r: notes.rate, x: notes.exempt },
      title: form.title,
      fields: [
        { name: "b", label: form.gross, value: payNumber(EXAMPLE, LOCALE) },
        {
          name: "p",
          label: form.period,
          type: "select",
          value: "y",
          options: [
            ["y", form.periods.year],
            ["m", form.periods.month],
          ],
        },
        {
          name: "n",
          label: form.pagas,
          type: "select",
          value: "14",
          options: [
            ["14", "14"],
            ["12", "12"],
          ],
        },
        { name: "h", label: form.children, type: "int", max: 20, value: "0" },
        { name: "t", label: form.underThree, type: "int", max: 20, value: "0" },
        { name: "s", label: form.alone, type: "check" },
      ],
      result: form.result,
      labels: w.rows,
      rows: amounts,
      // The tipo and its base, or the amount below which nothing is withheld.
      note: irpf.tax === 0 ? fmt(notes.exempt, { exempt: eur(none) }) : fmt(notes.rate, values),
    },
    sections: (href) => [
      <WideTable
        title={w.tableTitle}
        intro={w.tableIntro}
        head={w.tableHead}
        rows={[SMI_2026, ...SALARIES].map((gross) => {
          const row = esNet2026({ gross });
          const salary = whole(gross);
          return [
            gross === SMI_2026 ? (
              fmt(w.minimum, { salary })
            ) : (
              <a href={href(payAmountPath(`${gross}-a-year`))}>{salary}</a>
            ),
            ...[row.ss, row.irpf.tax, row.month14, row.net].map(eur),
          ];
        })}
      />,
      <Halves
        halves={[
          {
            title: w.ssTitle,
            text: fmt(w.ssIntro, values),
            table: {
              head: w.ssHead,
              rows: [
                ...SS_ITEMS.map((item) => [w.ssItems[item], percent(SS_RATES_2026[item])]),
                [w.ssItems.total, percent(SS_RATE_2026)],
              ],
            },
            notes: [fmt(w.solidarity, values)],
          },
          {
            title: w.irpfTitle,
            text: w.irpfIntro,
            table: {
              head: w.irpfHead,
              rows: IRPF_SCALE_2026.map(({ rate }, i) => [bands[i], percent(rate)]),
            },
          },
        ]}
      />,
      <Steps title={w.stepsTitle} items={w.steps} values={values} plain />,
    ],
    links: [
      [SEO_PATHS.salaryCalculator, w.hubLink],
      [payAmountPath(MX_NET_SLUG), w.mexicoLink],
    ],
  });
}
