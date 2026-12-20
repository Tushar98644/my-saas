/** @jsxImportSource @/lean */
// Brazil's five labour calculators as plain HTML, one template for all: rescisão, férias, hora extra, FGTS and 13º
// salário (/pt-br/salary-to-hourly-calculator/calculadora-rescisao and the rest, src/lib/pay/br-labor-words.ts).
// Each page has a working form (src/lean/client/br-labor.ts runs it with src/lib/pay/br-labor-form.ts, the same
// code that prints its example here), a worked example, a short rules table, questions and the laws they rest on,
// and links to the other four and to the salário líquido calculator. Portuguese only, written to public/_l/p by
// scripts/lean-build.ts beside the salary amount pages.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { localeSegment } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { money } from "@/lib/pay/amount-copy";
import { payAmountPath } from "@/lib/pay/amounts";
import {
  decimo2026,
  ferias2026,
  fgts2026,
  horaExtra2026,
  parseDay,
  rescisao2026,
  SAQUE_ANIVERSARIO,
  taxes,
} from "@/lib/pay/br-labor";
import {
  LABOR_FORM_ID,
  LABOR_KINDS,
  LABOR_ROWS,
  laborResult,
  type LaborKind,
} from "@/lib/pay/br-labor-form";
import { BR_LABOR_COMMON, BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/lib/pay/br-labor-words";
import { IRRF_REDUCTION_2026, IRRF_SIMPLIFIED_2026 } from "@/lib/pay/br-net";
import { BR_NET_SLUG } from "@/lib/pay/br-net-words";
import { cltWeekOn } from "@/lib/pay/clt";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { guideScripts } from "./guide-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";

export const SALARY_LABOR_LOCALE = "pt-BR" as const;

export function salaryLaborPath(kind: LaborKind): string {
  return payAmountPath(BR_LABOR_SLUG[kind]);
}

// Where scripts/lean-build.ts writes a page, under public/: beside the amount pages, at its rewritten address.
export function salaryLaborFile(kind: LaborKind): string {
  return `_l/p/${localeSegment(SALARY_LABOR_LOCALE)}/salary/${BR_LABOR_SLUG[kind]}.html`;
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

const brl = (value: number, cents = true) => money(value, SALARY_LABOR_LOCALE, cents);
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
  const locale = SALARY_LABOR_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const w = BR_LABOR_WORDS[kind];
  const c = BR_LABOR_COMMON;
  const path = salaryLaborPath(kind);
  const meta = salaryLaborMeta(kind, on);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      absoluteTitle: true,
      description: meta.description,
      path,
      locale,
      locales: [locale],
    }),
  );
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

  const main = (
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
        <section class="f gd">
          <h2>{fmt(w.exampleTitle, values)}</h2>
          <ol>
            {w.exampleSteps.map((line) => (
              <li>{fmt(line, values)}</li>
            ))}
          </ol>
        </section>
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
        <section class="f q">
          <h2>{c.faqTitle}</h2>
          <div>
            {w.faq.map((item) => (
              <details>
                <summary>{item.question}</summary>
                <p>{fmt(item.answer, values)}</p>
              </details>
            ))}
          </div>
        </section>
        <hr />
        <section class="f n">
          <h2>{c.linksTitle}</h2>
          <ul>
            {others.map((other) => (
              <li>
                <a href={href(salaryLaborPath(other))}>{BR_LABOR_WORDS[other].link}</a>
              </li>
            ))}
            <li>
              <a href={href(payAmountPath(BR_NET_SLUG))}>{c.netLink}</a>
            </li>
            {kind === "hora-extra" ? (
              <li>
                <a href={href(payAmountPath(SALARY_WEEK_SLUG))}>{c.weekLink}</a>
              </li>
            ) : null}
            <li>
              <a href={href(SEO_PATHS.salaryCalculator)}>{c.hubLink}</a>
            </li>
          </ul>
          <h3>{c.sourcesTitle}</h3>
          <ul>
            {w.sources.map((source) => (
              <li>
                <a href={source.href} rel="noopener">
                  {source.text}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <hr />
      </div>
      <section class="cs">
        <div>
          <img
            src={assets.otto.read ?? ""}
            alt={t.closing.otto}
            width="144"
            height="144"
            loading="lazy"
          />
          <h2>{t.closing.title}</h2>
          <a class="b g" href={ROUTES.dashboardJobs}>
            {t.closing.cta}
          </a>
          <p>{t.closing.note}</p>
        </div>
      </section>
    </Fragment>
  );

  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts: [guideScripts(assets).brLabor] }),
    route: `/[lang]${path}`,
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${path}` }],
    children: main,
  });
}
