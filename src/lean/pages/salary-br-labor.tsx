/** @jsxImportSource @/lean */
// Brazil's five labour calculators as plain HTML, one template for all: rescisão, férias, hora extra, FGTS and 13º
// salário (/pt-br/salary-to-hourly-calculator/calculadora-rescisao and the rest, src/features/salaries/lib/br-labor-words.ts).
// Each page has a working form (src/lean/client/br-labor.ts runs it with src/features/salaries/lib/br-labor-form.ts, the same
// code that prints its example here), a worked example, a short rules table, questions and the laws they rest on,
// and links to the other four and to the salário líquido calculator. Portuguese only, written to public/_l/p by
// scripts/site-build/lean-build.ts beside the salary amount pages.
import { fmt } from "@/i18n/fmt";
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
  BR_LABOR_COMMON,
  BR_LABOR_SLUG,
  BR_LABOR_WORDS,
} from "@/features/salaries/lib/br-labor-words";
import { IRRF_REDUCTION_2026, IRRF_SIMPLIFIED_2026 } from "@/features/salaries/lib/br-net";
import { BR_NET_SLUG } from "@/features/salaries/lib/br-net-words";
import { cltWeekOn } from "@/features/salaries/lib/clt";
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { Links, type PayHref, Questions, renderPayPage, Steps } from "./salary-parts";
import { Fragment } from "../jsx-runtime";
import { SALARY_WEEK_SLUG } from "./salary-week";

const LOCALE = "pt-BR";

export function salaryLaborPath(kind: LaborKind): string {
  return payAmountPath(BR_LABOR_SLUG[kind]);
}

type Field = {
  name: string;
  type: "money" | "int" | "date" | "select";
  value: string;
  min?: number;
  max?: number;
  options?: readonly string[];
};

// Each form's fields with the example's values, which the page prints worked out before the script runs.
function fieldsOf(kind: LaborKind, on: Date): Field[] {
  const salary: Field = { name: "b", type: "money", value: "3.000" };
  const dependents: Field = { name: "d", type: "int", value: "0", min: 0, max: 20 };
  switch (kind) {
    case "rescisao":
      return [
        salary,
        { name: "a", type: "date", value: "2024-03-01" },
        { name: "e", type: "date", value: "2026-07-15" },
        { name: "t", type: "select", value: "s", options: ["s", "p", "j", "a"] },
        { name: "v", type: "select", value: "i", options: ["i", "t", "n"] },
        { name: "f", type: "int", value: "0", min: 0, max: 2 },
        { name: "g", type: "money", value: "" },
        dependents,
      ];
    case "ferias":
      return [
        salary,
        { name: "m", type: "money", value: "" },
        { name: "n", type: "int", value: "30", min: 5, max: 30 },
        { name: "v", type: "select", value: "0", options: ["0", "1"] },
        dependents,
      ];
    case "hora-extra":
      return [
        salary,
        {
          name: "q",
          type: "select",
          value: String(cltWeekOn(on).divisor),
          options: ["220", "210", "200"],
        },
        { name: "h", type: "money", value: "10" },
        { name: "x", type: "money", value: "0" },
        { name: "n", type: "money", value: "0" },
        { name: "u", type: "int", value: "26", min: 1, max: 31 },
        { name: "r", type: "int", value: "4", min: 0, max: 31 },
      ];
    case "fgts":
      return [
        salary,
        { name: "n", type: "int", value: "12", min: 1, max: 600 },
        { name: "t", type: "select", value: "c", options: ["c", "a"] },
      ];
    case "decimo-terceiro":
      return [
        salary,
        {
          name: "n",
          type: "select",
          value: "12",
          options: Array.from({ length: 12 }, (_, index) => String(index + 1)),
        },
        dependents,
      ];
  }
}

const brl = (value: number, cents = true) => money(value, LOCALE, cents);
const percent = (rate: number) =>
  `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(rate * 100)}%`;
const day = (date: Date) => date.toLocaleDateString("pt-BR", { timeZone: "UTC" });

// The figures each page's sentences quote, worked out from its example.
function valuesOf(kind: LaborKind, on: Date): Record<string, string | number> {
  const field = Object.fromEntries(fieldsOf(kind, on).map((f) => [f.name, f.value]));
  const salary = 3_000;
  const base = { salary: brl(salary, false) };
  switch (kind) {
    case "rescisao": {
      const start = parseDay(field.a ?? "")!;
      const end = parseDay(field.e ?? "")!;
      const r = rescisao2026({ salary, start, end, exit: "s", notice: "i" });
      return {
        ...base,
        start: day(start),
        end: day(end),
        projected: day(r.projectedEnd),
        years: r.years,
        noticeDays: r.noticeDays,
        balanceDays: r.balanceDays,
        m13: r.thirteenthMonths,
        mf: r.vacationMonths,
        saldo: brl(r.saldo),
        aviso: brl(r.aviso),
        thirteenth: brl(r.thirteenth),
        ferias: brl(r.ferias),
        terco: brl(r.terco),
        inssSaldo: brl(taxes(r.saldo).inss),
        inss13: brl(taxes(r.thirteenth).inss),
        irrf: brl(r.irrf),
        net: brl(r.net),
        fine: brl(r.fine),
        withdraw: brl(r.withdraw),
      };
    }
    case "ferias": {
      const f = ferias2026({ salary, days: 30, sell: false });
      const sold = ferias2026({ salary, days: 20, sell: true });
      return {
        ...base,
        ferias: brl(f.ferias),
        terco: brl(f.terco),
        taxed: brl(f.ferias + f.terco),
        inss: brl(f.inss),
        simplified: brl(IRRF_SIMPLIFIED_2026),
        base: brl(f.irrf.base),
        table: brl(f.irrf.table),
        exempt: brl(IRRF_REDUCTION_2026.exemptUpTo),
        net: brl(f.net),
        ferias20: brl(sold.ferias),
        abono: brl(sold.abono),
        abonoTotal: brl(sold.abono + sold.abonoTerco),
        net20: brl(sold.net),
      };
    }
    case "hora-extra": {
      const week = cltWeekOn(on);
      const h = horaExtra2026({
        salary,
        divisor: week.divisor,
        at50: 10,
        at100: 0,
        night: 0,
        workdays: 26,
        restDays: 4,
      });
      return {
        ...base,
        divisor: week.divisor,
        hours: week.hours,
        hour: brl(h.hour),
        rate50: brl((salary / week.divisor) * 1.5),
        at50: brl(h.at50),
        workdays: 26,
        rest: 4,
        dsr: brl(h.dsr),
        total: brl(h.total),
      };
    }
    case "fgts": {
      const months = 12;
      const g = fgts2026({ salary, months });
      const index = SAQUE_ANIVERSARIO.findIndex((row) => g.balance <= row.upTo);
      const band = SAQUE_ANIVERSARIO[index]!;
      return {
        ...base,
        months,
        monthly: brl(g.monthly),
        thirteenth: brl(salary * 0.08),
        third: brl((salary / 3) * 0.08),
        deposits: brl(g.deposits),
        balance: brl(g.balance),
        fine40: brl(g.fine40),
        fine20: brl(g.fine20),
        from: brl((SAQUE_ANIVERSARIO[index - 1]?.upTo ?? 0) + 0.01),
        to: brl(band.upTo),
        rate: percent(band.rate),
        extra: brl(band.extra),
        aniversario: brl(g.aniversario),
      };
    }
    case "decimo-terceiro": {
      const d = decimo2026({ salary, months: 12 });
      const high = decimo2026({ salary: 6_000, months: 12 });
      const r = IRRF_REDUCTION_2026;
      return {
        ...base,
        gross: brl(d.gross),
        first: brl(d.first),
        inss: brl(d.inss),
        simplified: brl(IRRF_SIMPLIFIED_2026),
        base: brl(d.irrf.base),
        irrf: brl(d.irrf.tax),
        second: brl(d.second),
        net: brl(d.net),
        salary6: brl(6_000, false),
        inss6: brl(high.inss),
        table6: brl(high.irrf.table),
        reduction6: brl(high.irrf.reduction),
        irrf6: brl(high.irrf.tax),
        second6: brl(high.second),
        exempt: brl(r.exemptUpTo),
        from: brl(r.exemptUpTo + 0.01),
        upTo: brl(r.upTo),
      };
    }
  }
}

export function salaryLaborMeta(
  kind: LaborKind,
  on: Date = new Date(),
): { title: string; description: string } {
  const w = BR_LABOR_WORDS[kind];
  return { title: w.title, description: fmt(w.description, valuesOf(kind, on)) };
}

// The saque-aniversário annex as the FGTS page's table; the other pages' rules are words.
function rulesOf(kind: LaborKind): readonly (readonly string[])[] {
  if (kind !== "fgts") return BR_LABOR_WORDS[kind].rules;
  return SAQUE_ANIVERSARIO.map((band, index) => {
    const from = SAQUE_ANIVERSARIO[index - 1]?.upTo;
    const range =
      from === undefined
        ? `até ${brl(band.upTo)}`
        : band.upTo === Infinity
          ? `acima de ${brl(from)}`
          : `de ${brl(from + 0.01)} até ${brl(band.upTo)}`;
    return [range, percent(band.rate), band.extra ? brl(band.extra) : "—"];
  });
}

function Input({ field, label, kind }: { field: Field; label: string; kind: LaborKind }) {
  const options = BR_LABOR_WORDS[kind].form.options?.[field.name];
  if (field.type === "select")
    return (
      <label>
        {label}
        <select name={field.name}>
          {(field.options ?? []).map((value) =>
            value === field.value ? (
              <option value={value} selected>
                {options?.[value] ?? value}
              </option>
            ) : (
              <option value={value}>{options?.[value] ?? value}</option>
            ),
          )}
        </select>
      </label>
    );
  if (field.type === "date")
    return (
      <label>
        {label}
        <input name={field.name} type="date" value={field.value} />
      </label>
    );
  if (field.type === "int")
    return (
      <label>
        {label}
        <input
          name={field.name}
          type="number"
          inputmode="numeric"
          min={String(field.min ?? 0)}
          max={String(field.max ?? 99)}
          value={field.value}
        />
      </label>
    );
  return (
    <label>
      {label}
      <input
        name={field.name}
        inputmode="decimal"
        autocomplete="off"
        placeholder="0"
        value={field.value}
      />
    </label>
  );
}

export async function renderSalaryLabor(
  kind: LaborKind,
  assets: LeanAssets,
  on: Date = new Date(),
): Promise<string> {
  const w = BR_LABOR_WORDS[kind];
  const c = BR_LABOR_COMMON;
  const fields = fieldsOf(kind, on);
  const example = laborResult(kind, Object.fromEntries(fields.map((f) => [f.name, f.value])));
  if (!example) throw new Error(`labour calculator ${kind}: the example has no result`);
  const values = valuesOf(kind, on);
  const rows: [Field[], ...Field[][]] = [[]];
  for (const field of fields) {
    const last = rows[rows.length - 1]!;
    if (last.length === 3) rows.push([field]);
    else last.push(field);
  }
  const rules = rulesOf(kind);
  const others = LABOR_KINDS.filter((other) => other !== kind);

  const main = (href: PayHref) => (
    <Fragment>
      <header class="h">
        <p>{w.eyebrow}</p>
        <h1>{w.h1}</h1>
        <p>{w.lead}</p>
        <p>{c.updated}</p>
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form id={LABOR_FORM_ID[kind]} data-e={c.empty}>
              <h2>{w.form.title}</h2>
              {rows.map((group) => (
                <div class="g3">
                  {group.map((field) => (
                    <Input
                      field={field}
                      label={w.form.fields[field.name] ?? field.name}
                      kind={kind}
                    />
                  ))}
                </div>
              ))}
              {w.form.hint ? <p id="wh">{w.form.hint}</p> : null}
              <section aria-live="polite">
                <h2>{c.result}</h2>
                <output>
                  <dl>
                    {LABOR_ROWS[kind].map((row) => (
                      <div>
                        <dt>{w.rows[row]}</dt>
                        <dd data-k={row}>{brl(example.rows[row] ?? 0)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{example.note}</p>
                </output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <Steps title={fmt(w.exampleTitle, values)} items={w.exampleSteps} values={values} />
        <hr />
        <section class="f g1 gw">
          <div>
            <h2>{w.rulesTitle}</h2>
            {w.rulesIntro ? <p>{w.rulesIntro}</p> : null}
          </div>
          <table>
            <tr>
              {w.rulesHead.map((cell) => (
                <th>{cell}</th>
              ))}
            </tr>
            {rules.map((row) => (
              <tr>
                {row.map((cell) => (
                  <td>{cell}</td>
                ))}
              </tr>
            ))}
          </table>
        </section>
        <hr />
        <Questions title={c.faqTitle} items={w.faq} values={values} />
        <hr />
        <Links
          title={c.linksTitle}
          links={[
            ...others.map((other) => ({
              href: href(salaryLaborPath(other)),
              text: BR_LABOR_WORDS[other].link,
            })),
            { href: href(payAmountPath(BR_NET_SLUG)), text: c.netLink },
            ...(kind === "hora-extra"
              ? [{ href: href(payAmountPath(SALARY_WEEK_SLUG)), text: c.weekLink }]
              : []),
            { href: href(SEO_PATHS.salaryCalculator), text: c.hubLink },
          ]}
          sourcesTitle={c.sourcesTitle}
          sources={w.sources}
        />
        <hr />
      </div>
    </Fragment>
  );

  return renderPayPage({
    locale: LOCALE,
    path: salaryLaborPath(kind),
    meta: { ...salaryLaborMeta(kind, on), absoluteTitle: true },
    assets,
    scripts: [assets.scripts.brLabor],
    main,
  });
}
