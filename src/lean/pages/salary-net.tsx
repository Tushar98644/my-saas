/** @jsxImportSource @/lean */
// Brazil's salário líquido calculator (/pt-br/salary-to-hourly-calculator/calculadora-salario-liquido) as plain
// HTML: gross to net pay with the 2026 INSS and income tax tables (src/lib/pay/br-net.ts), a worked example, a
// table of common salaries linking their monthly pages, and the tables themselves. Portuguese only, written to
// public/_l/p by scripts/lean-build.ts beside the salary amount pages; src/lean/client/br-net.ts runs the form.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { localeSegment } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { money, payNumber } from "@/lib/pay/amount-copy";
import { payAmountPath } from "@/lib/pay/amounts";
import {
  brNet2026,
  INSS_2026,
  INSS_CEILING_2026,
  inss2026,
  IRRF_2026,
  IRRF_DEPENDENT_2026,
  IRRF_REDUCTION_2026,
  IRRF_SIMPLIFIED_2026,
  type BrNet,
} from "@/lib/pay/br-net";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/lib/pay/br-net-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { guideScripts } from "./guide-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";
import { LABOR_KINDS } from "@/lib/pay/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/lib/pay/br-labor-words";

export const SALARY_NET_SLUG = BR_NET_SLUG;
export const SALARY_NET_PATH = payAmountPath(SALARY_NET_SLUG);
export const SALARY_NET_LOCALE = "pt-BR" as const;

// The example salary, and the salaries the table lists: the 2026 minimum wage (Decreto 12.797/2025) first, each
// one a monthly amount page (src/lib/pay/amounts.ts).
export const NET_EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [
  MINIMUM_WAGE,
  2_000,
  2_500,
  3_000,
  3_500,
  4_000,
  4_500,
  5_000,
  5_500,
  6_000,
  7_000,
  8_000,
  9_000,
  10_000,
];
const ROWS = ["gross", "inss", "irrf", "other", "net"] as const;

const brl = (value: number, cents = true) => money(value, SALARY_NET_LOCALE, cents);
const percent = (rate: number) =>
  `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(rate * 100)}%`;

// The sentences under the result: which deduction the tax used, and what the 2026 reduction did to it.
export function netNote(pay: BrNet): string {
  const { irrf } = pay;
  const notes = BR_NET_WORDS.notes;
  const values = {
    deducted: brl(irrf.deducted),
    base: brl(irrf.base),
    table: brl(irrf.table),
    reduction: brl(irrf.reduction),
  };
  const lines = [fmt(irrf.deduction === "simplified" ? notes.simplified : notes.legal, values)];
  if (irrf.reduction > 0) lines.push(fmt(irrf.tax === 0 ? notes.zeroed : notes.reduced, values));
  return lines.join(" ");
}

// The 2026 reduction's limits, as the page writes them.
function reductionValues() {
  const r = IRRF_REDUCTION_2026;
  return {
    exemptUpTo: brl(r.exemptUpTo),
    exemptMax: brl(r.exemptMax),
    from: brl(r.exemptUpTo + 0.01),
    upTo: brl(r.upTo),
    base: brl(r.base),
    slope: new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 }).format(r.slope),
  };
}

export function salaryNetMeta(): { title: string; description: string } {
  const w = BR_NET_WORDS;
  const pay = brNet2026({ gross: NET_EXAMPLE });
  return {
    title: w.title,
    description: fmt(w.description, {
      exempt: brl(IRRF_REDUCTION_2026.exemptUpTo, false),
      gross: brl(NET_EXAMPLE, false),
      net: brl(pay.net),
    }),
  };
}

export async function renderSalaryNet(assets: LeanAssets): Promise<string> {
  const locale = SALARY_NET_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const w = BR_NET_WORDS;
  const meta = salaryNetMeta();
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      absoluteTitle: true,
      description: meta.description,
      path: SALARY_NET_PATH,
      locale,
      locales: [locale],
    }),
  );
  const example = brNet2026({ gross: NET_EXAMPLE });
  const [band1, band2] = INSS_2026;
  const reduction = reductionValues();
  const values = {
    ...reduction,
    exempt: brl(IRRF_REDUCTION_2026.exemptUpTo, false),
    gross: brl(NET_EXAMPLE, false),
    inss: brl(example.inss),
    net: brl(example.net),
    tax: brl(example.irrf.tax),
    base: brl(example.irrf.base),
    simplified: brl(IRRF_SIMPLIFIED_2026),
    dependent: brl(IRRF_DEPENDENT_2026),
    irExempt: brl(IRRF_2026[0].upTo),
    ceiling: brl(INSS_CEILING_2026),
    max: brl(inss2026(INSS_CEILING_2026)),
    band1: brl(band1.upTo),
    band2: brl(band2.upTo - band1.upTo),
    band3: brl(NET_EXAMPLE - band2.upTo),
  };
  const amounts: Record<(typeof ROWS)[number], number> = {
    gross: example.gross,
    inss: example.inss,
    irrf: example.irrf.tax,
    other: example.other,
    net: example.net,
  };
  const monthPage = (salary: number) => href(payAmountPath(`${salary}-a-month`));

  const main = (
    <Fragment>
      <header class="h">
        <p>{w.eyebrow}</p>
        <h1>{w.h1}</h1>
        <p>{fmt(w.lead, values)}</p>
        <p>{w.updated}</p>
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form
              id="sl"
              data-e={w.form.empty}
              data-s={w.notes.simplified}
              data-l={w.notes.legal}
              data-z={w.notes.zeroed}
              data-r={w.notes.reduced}
            >
              <h2>{w.form.title}</h2>
              <div class="g3">
                <label>
                  {w.form.gross}
                  <input
                    name="b"
                    inputmode="decimal"
                    autocomplete="off"
                    value={payNumber(NET_EXAMPLE, locale)}
                  />
                </label>
                <label>
                  {w.form.dependents}
                  <input name="d" type="number" inputmode="numeric" min="0" max="20" value="0" />
                </label>
                <label>
                  {w.form.other}
                  <input
                    name="o"
                    inputmode="decimal"
                    autocomplete="off"
                    placeholder="0"
                    aria-describedby="wh"
                  />
                </label>
              </div>
              <p id="wh">{w.form.otherHint}</p>
              <section aria-live="polite">
                <h2>{w.form.result}</h2>
                <output>
                  <dl>
                    {ROWS.map((row) => (
                      <div>
                        <dt>{w.rows[row]}</dt>
                        <dd data-k={row}>{brl(amounts[row])}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{netNote(example)}</p>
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
            <h2>{w.tableTitle}</h2>
            <p>{w.tableIntro}</p>
          </div>
          <table>
            <tr>
              <th>{w.tableHead.gross}</th>
              <th>{w.tableHead.inss}</th>
              <th>{w.tableHead.irrf}</th>
              <th>{w.tableHead.net}</th>
            </tr>
            {SALARIES.map((salary) => {
              const pay = brNet2026({ gross: salary });
              return (
                <tr>
                  <td>
                    <a href={monthPage(salary)}>
                      {salary === MINIMUM_WAGE
                        ? fmt(w.minimum, { salary: brl(salary, false) })
                        : brl(salary, false)}
                    </a>
                  </td>
                  <td>{brl(pay.inss)}</td>
                  <td>{brl(pay.irrf.tax)}</td>
                  <td>{brl(pay.net)}</td>
                </tr>
              );
            })}
          </table>
        </section>
        <hr />
        <section class="f g1">
          <div>
            <h2>{w.inssTitle}</h2>
            <p>{fmt(w.inssIntro, values)}</p>
            <table>
              <tr>
                <th>{w.inssHead.band}</th>
                <th>{w.inssHead.rate}</th>
              </tr>
              {INSS_2026.map((band, index) => {
                const from = INSS_2026[index - 1]?.upTo;
                return (
                  <tr>
                    <td>
                      {from === undefined
                        ? fmt(w.bandFirst, { to: brl(band.upTo) })
                        : fmt(w.band, { from: brl(from + 0.01), to: brl(band.upTo) })}
                    </td>
                    <td>{percent(band.rate)}</td>
                  </tr>
                );
              })}
            </table>
          </div>
          <div>
            <h2>{w.irrfTitle}</h2>
            <p>{fmt(w.irrfIntro, values)}</p>
            <table>
              <tr>
                <th>{w.irrfHead.band}</th>
                <th>{w.irrfHead.rate}</th>
                <th>{w.irrfHead.deduct}</th>
              </tr>
              {IRRF_2026.map((band, index) => {
                const from = IRRF_2026[index - 1]?.upTo;
                return (
                  <tr>
                    <td>
                      {from === undefined
                        ? fmt(w.bandFirst, { to: brl(band.upTo) })
                        : band.upTo === Infinity
                          ? fmt(w.bandTop, { from: brl(from) })
                          : fmt(w.band, { from: brl(from + 0.01), to: brl(band.upTo) })}
                    </td>
                    <td>{band.rate ? percent(band.rate) : w.exempt}</td>
                    <td>{band.deduct ? brl(band.deduct) : "0"}</td>
                  </tr>
                );
              })}
            </table>
          </div>
        </section>
        <hr />
        <section class="f gd">
          <h2>{w.reductionTitle}</h2>
          <ul>
            {w.reduction.map((line) => (
              <li>{fmt(line, reduction)}</li>
            ))}
          </ul>
        </section>
        <hr />
        <section class="f q">
          <h2>{w.faqTitle}</h2>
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
          <h2>{w.linksTitle}</h2>
          <ul>
            <li>
              <a href={href(SEO_PATHS.salaryCalculator)}>{w.hubLink}</a>
            </li>
            <li>
              <a href={href(payAmountPath(SALARY_WEEK_SLUG))}>{w.weekLink}</a>
            </li>
            {LABOR_KINDS.map((kind) => (
              <li>
                <a href={href(payAmountPath(BR_LABOR_SLUG[kind]))}>{BR_LABOR_WORDS[kind].link}</a>
              </li>
            ))}
          </ul>
          <h3>{w.sourcesTitle}</h3>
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
    head: headTags({ meta: metadata, assets, scripts: [guideScripts(assets).brNet] }),
    route: `/[lang]${SALARY_NET_PATH}`,
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${SALARY_NET_PATH}` }],
    children: main,
  });
}

// Where scripts/lean-build.ts writes the page, under public/: beside the amount pages, at its rewritten address.
export function salaryNetFile(): string {
  return `_l/p/${localeSegment(SALARY_NET_LOCALE)}/salary/${SALARY_NET_SLUG}.html`;
}
