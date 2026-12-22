/** @jsxImportSource @/lean */
// Brazil's five labour calculators as plain HTML, one template for all: rescisão, férias, hora extra, FGTS and 13º
// salário (/pt-br/salary-to-hourly-calculator/calculadora-rescisao and the rest, src/features/salaries/lib/br-labor-words.ts).
// Each page has a working form (src/lean/client/br-labor.ts runs it with src/features/salaries/lib/br-labor-form.ts, the same
// code that prints its example here), a worked example, a short rules table, questions and the laws they rest on,
// and links to the other four and to the salário líquido calculator. Portuguese only, written to public/_l/p by
// scripts/site-build/lean-build.ts beside the salary amount pages.
import { SEO_PATHS } from "@/content/paths";
import { money } from "@/features/salaries/lib/amount-copy";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import {
  decimo2026,
  ferias2026,
  fgts2026,
  horaExtra2026,
  parseDay,
  rescisao2026,
  SAQUE_ANIVERSARIO,
  taxes,
} from "@/features/salaries/lib/br-labor";
import {
  LABOR_FORM_ID,
  LABOR_KINDS,
  LABOR_ROWS,
  laborResult,
  type LaborKind,
} from "@/features/salaries/lib/br-labor-form";
import {
  BR_LABOR_COMMON as c,
  BR_LABOR_SLUG,
  BR_LABOR_WORDS,
} from "@/features/salaries/lib/br-labor-words";
import { IRRF_REDUCTION_2026, IRRF_SIMPLIFIED_2026 } from "@/features/salaries/lib/br-net";
import { BR_NET_SLUG } from "@/features/salaries/lib/br-net-words";
import { cltWeekOn } from "@/features/salaries/lib/clt";
import type { LeanAssets } from "../assets";
import {
  bandNames,
  each,
  percentIn,
  renderCalculator,
  WideTable,
  worded,
  type FieldRule,
} from "./salary-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";

const LOCALE = "pt-BR";
const brl = (value: number) => money(value, LOCALE, true);
const whole = (value: number) => money(value, LOCALE, false);
const percent = percentIn("pt-BR", 1);
const day = (date: Date) => date.toLocaleDateString("pt-BR", { timeZone: "UTC" });

const amount = (name: string, value: string): FieldRule => ({ name, value, placeholder: "0" });
const int = (name: string, value: string, min: number, max: number): FieldRule => ({
  name,
  type: "int",
  value,
  min,
  max,
});
const select = (name: string, value: string, options: readonly string[]): FieldRule => ({
  name,
  type: "select",
  value,
  options,
});

const salary = 3_000;
const SALARY = amount("b", "3.000");
const DEPENDENTS = int("d", "0", 0, 20);
const START = "2024-03-01";
const END = "2026-07-15";

// Each form's fields with the example's values, which the page prints worked out before the script runs, and the
// figures the page's sentences quote from that example.
const EXAMPLES: Record<
  LaborKind,
  (on: Date) => { fields: FieldRule[]; values: Record<string, string | number> }
> = {
  rescisao: () => {
    const [start, end] = [parseDay(START)!, parseDay(END)!];
    const r = rescisao2026({ salary, start, end, exit: "s", notice: "i" });
    const { saldo, aviso, thirteenth, ferias, terco, irrf, net, fine, withdraw } = r;
    return {
      fields: [
        SALARY,
        { name: "a", type: "date", value: START },
        { name: "e", type: "date", value: END },
        select("t", "s", ["s", "p", "j", "a"]),
        select("v", "i", ["i", "t", "n"]),
        int("f", "0", 0, 2),
        amount("g", ""),
        DEPENDENTS,
      ],
      values: {
        start: day(start),
        end: day(end),
        projected: day(r.projectedEnd),
        years: r.years,
        noticeDays: r.noticeDays,
        balanceDays: r.balanceDays,
        m13: r.thirteenthMonths,
        mf: r.vacationMonths,
        ...each(brl, {
          ...{ saldo, aviso, thirteenth, ferias, terco, irrf, net, fine, withdraw },
          inssSaldo: taxes(saldo).inss,
          inss13: taxes(thirteenth).inss,
        }),
      },
    };
  },
  ferias: () => {
    const { ferias, terco, inss, irrf, net } = ferias2026({ salary, days: 30, sell: false });
    const sold = ferias2026({ salary, days: 20, sell: true });
    return {
      fields: [
        SALARY,
        amount("m", ""),
        int("n", "30", 5, 30),
        select("v", "0", ["0", "1"]),
        DEPENDENTS,
      ],
      values: each(brl, {
        ...{ ferias, terco, inss, net },
        taxed: ferias + terco,
        simplified: IRRF_SIMPLIFIED_2026,
        base: irrf.base,
        table: irrf.table,
        exempt: IRRF_REDUCTION_2026.exemptUpTo,
        ferias20: sold.ferias,
        abono: sold.abono,
        abonoTotal: sold.abono + sold.abonoTerco,
        net20: sold.net,
      }),
    };
  },
  "hora-extra": (on) => {
    const { divisor, hours } = cltWeekOn(on);
    const [workdays, rest] = [26, 4];
    const { hour, at50, dsr, total } = horaExtra2026({
      ...{ salary, divisor, workdays, restDays: rest },
      ...{ at50: 10, at100: 0, night: 0 },
    });
    return {
      fields: [
        SALARY,
        select("q", String(divisor), ["220", "210", "200"]),
        amount("h", "10"),
        amount("x", "0"),
        amount("n", "0"),
        int("u", String(workdays), 1, 31),
        int("r", String(rest), 0, 31),
      ],
      values: {
        ...{ divisor, hours, workdays, rest },
        ...each(brl, { hour, rate50: (salary / divisor) * 1.5, at50, dsr, total }),
      },
    };
  },
  fgts: () => {
    const months = 12;
    const { monthly, deposits, balance, fine40, fine20, aniversario } = fgts2026({
      salary,
      months,
    });
    const index = SAQUE_ANIVERSARIO.findIndex((row) => balance <= row.upTo);
    const { upTo, rate, extra } = SAQUE_ANIVERSARIO[index]!;
    return {
      fields: [SALARY, int("n", String(months), 1, 600), select("t", "c", ["c", "a"])],
      values: {
        months,
        rate: percent(rate),
        ...each(brl, {
          ...{ monthly, deposits, balance, fine40, fine20, aniversario, extra },
          thirteenth: salary * 0.08,
          third: (salary / 3) * 0.08,
          from: (SAQUE_ANIVERSARIO[index - 1]?.upTo ?? 0) + 0.01,
          to: upTo,
        }),
      },
    };
  },
  "decimo-terceiro": () => {
    const { gross, first, inss, irrf, second, net } = decimo2026({ salary, months: 12 });
    const high = decimo2026({ salary: 6_000, months: 12 });
    const { exemptUpTo, upTo } = IRRF_REDUCTION_2026;
    const months = Array.from({ length: 12 }, (_, index) => String(index + 1));
    return {
      fields: [SALARY, select("n", "12", months), DEPENDENTS],
      values: {
        ...each(brl, {
          ...{ gross, first, inss, second, net, upTo },
          simplified: IRRF_SIMPLIFIED_2026,
          base: irrf.base,
          irrf: irrf.tax,
          inss6: high.inss,
          table6: high.irrf.table,
          reduction6: high.irrf.reduction,
          irrf6: high.irrf.tax,
          second6: high.second,
          exempt: exemptUpTo,
          from: exemptUpTo + 0.01,
        }),
        salary6: whole(6_000),
      },
    };
  },
};

// The saque-aniversário annex as the FGTS page's table; the other pages' rules are words.
function fgtsRules(): string[][] {
  const words = { bandFirst: "até {to}", band: "de {from} até {to}", bandTop: "acima de {from}" };
  const bands = bandNames(SAQUE_ANIVERSARIO, words, brl, 0.01);
  return SAQUE_ANIVERSARIO.map(({ rate, extra }, index) => [
    ...[bands[index]!, percent(rate), extra ? brl(extra) : "—"],
  ]);
}

// The row each answer comes down to.
const LABOR_MAIN: Record<LaborKind, string> = {
  rescisao: "net",
  ferias: "net",
  "hora-extra": "total",
  fgts: "balance",
  "decimo-terceiro": "net",
};

export async function renderSalaryLabor(kind: LaborKind, assets: LeanAssets): Promise<string> {
  const w = BR_LABOR_WORDS[kind];
  const { fields, values } = EXAMPLES[kind](new Date());
  const typed = Object.fromEntries(fields.map((field) => [field.name, field.value ?? ""]));
  const example = laborResult(kind, typed);
  if (!example) throw new Error(`labour calculator ${kind}: the example has no result`);

  return renderCalculator({
    locale: LOCALE,
    path: payAmountPath(BR_LABOR_SLUG[kind]),
    assets,
    script: assets.scripts.brLabor,
    words: { ...c, ...w },
    values: { salary: whole(salary), ...values },
    form: {
      id: LABOR_FORM_ID[kind],
      says: { e: c.empty, order: c.order },
      name: w.form.title,
      fields: worded(fields, w.form),
      main: LABOR_MAIN[kind],
      labels: w.rows,
      rows: Object.fromEntries(LABOR_ROWS[kind].map((row) => [row, brl(example.rows[row] ?? 0)])),
      note: example.note,
    },
    sections: () => [
      <WideTable
        title={w.rulesTitle}
        intro={w.rulesIntro}
        head={w.rulesHead}
        rows={kind === "fgts" ? fgtsRules() : w.rules}
        text={kind !== "fgts"}
      />,
    ],
    links: [
      ...LABOR_KINDS.filter((other) => other !== kind).map(
        (other) => [payAmountPath(BR_LABOR_SLUG[other]), BR_LABOR_WORDS[other].link] as const,
      ),
      [payAmountPath(BR_NET_SLUG), c.netLink],
      ...(kind === "hora-extra" ? [[payAmountPath(SALARY_WEEK_SLUG), c.weekLink] as const] : []),
      [SEO_PATHS.salaryCalculator, c.hubLink],
    ],
  });
}
