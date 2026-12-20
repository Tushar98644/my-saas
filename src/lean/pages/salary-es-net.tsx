/** @jsxImportSource @/lean */
// Spain's sueldo neto calculator (/es/salary-to-hourly-calculator/calculadora-sueldo-neto) as plain HTML: gross to
// net pay with the 2026 Seguridad Social and IRPF withholding (src/lib/pay/es-net.ts), a worked example, a table of
// common salaries linking their yearly pages, and the tables themselves. Spanish only, written to public/_l/p by
// scripts/lean-build.ts beside the salary amount pages; src/lean/client/es-net.ts runs the form.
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
  CAP_2026,
  CHILD_MINIMUM_2026,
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
  type EsNet,
} from "@/lib/pay/es-net";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/lib/pay/es-net-words";
import { MX_NET_SLUG } from "@/lib/pay/mx-net-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { guideScripts } from "./guide-parts";

export const SALARY_ES_NET_SLUG = ES_NET_SLUG;
export const SALARY_ES_NET_PATH = payAmountPath(SALARY_ES_NET_SLUG);
export const SALARY_ES_NET_LOCALE = "es" as const;

// The example salary, and the salaries the table lists: the 2026 SMI (Real Decreto 126/2026, 17.094 € a year,
// which has no page of its own) first, then yearly amounts that each have a page (src/lib/pay/amounts.ts).
export const ES_NET_EXAMPLE = 30_000;
const SMI_2026 = 17_094;
const SALARIES = [
  SMI_2026,
  20_000,
  22_000,
  24_000,
  25_000,
  28_000,
  30_000,
  32_000,
  35_000,
  40_000,
  45_000,
  50_000,
  60_000,
  70_000,
  80_000,
  100_000,
];
const ROWS = ["gross", "ss", "irpf", "net", "month12", "month14"] as const;
const SS_ITEMS = ["common", "unemployment", "training", "mei"] as const;

const eur = (value: number, cents = true) => money(value, SALARY_ES_NET_LOCALE, cents);
const percent = (rate: number, digits = 2) =>
  `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: digits }).format(rate * 100)}%`;

// The sentence under the result: the tipo and its base, or the amount below which nothing is withheld.
export function esNetNote(pay: EsNet): string {
  const notes = ES_NET_WORDS.notes;
  if (pay.irpf.tax === 0) return fmt(notes.exempt, { exempt: eur(EXEMPT_2026.other[0]) });
  return fmt(notes.rate, {
    rate: `${new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2 }).format(pay.irpf.rate)}%`,
    base: eur(pay.irpf.base),
    minimum: eur(pay.irpf.minimum),
  });
}

// The figures the page's sentences quote, worked out from the example salary.
function esValues() {
  const pay = esNet2026({ gross: ES_NET_EXAMPLE });
  const smi = esNet2026({ gross: SMI_2026 });
  const r = WORK_REDUCTION_2026;
  return {
    gross: eur(ES_NET_EXAMPLE, false),
    ss: eur(pay.ss),
    ssRate: percent(SS_RATE_2026),
    tax: eur(pay.irpf.tax),
    net: eur(pay.net),
    month12: eur(pay.month12),
    month14: eur(pay.month14),
    rate: `${new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2 }).format(pay.irpf.rate)}%`,
    base: eur(pay.irpf.base),
    minimum: eur(pay.irpf.minimum),
    quota: eur(pay.irpf.quota),
    scaleBase: eur(irpfScale2026(pay.irpf.base)),
    scaleMinimum: eur(irpfScale2026(pay.irpf.minimum)),
    expenses: eur(OTHER_EXPENSES_2026, false),
    max: eur(SS_MAX_BASE_2026),
    full: eur(r.full, false),
    fullUpTo: eur(r.fullUpTo, false),
    upTo: eur(r.upTo),
    many: eur(MANY_CHILDREN_2026.amount, false),
    personal: eur(PERSONAL_MINIMUM_2026, false),
    child1: eur(CHILD_MINIMUM_2026[0], false),
    child2: eur(CHILD_MINIMUM_2026[1], false),
    child3: eur(CHILD_MINIMUM_2026[2], false),
    child4: eur(CHILD_MINIMUM_2026[3], false),
    under3: eur(UNDER_THREE_2026, false),
    capUpTo: eur(CAP_2026.upTo, false),
    exempt: eur(EXEMPT_2026.other[0], false),
    exempt1: eur(EXEMPT_2026.other[1], false),
    exempt2: eur(EXEMPT_2026.other[2], false),
    smi: eur(SMI_2026, false),
    smiMonth: eur(SMI_2026 / 14, false),
    smiTax: eur(smi.irpf.tax),
    r1: percent(SOLIDARITY_2026[0].rate),
    r2: percent(SOLIDARITY_2026[1].rate),
    r3: percent(SOLIDARITY_2026[2].rate),
    b1: eur(SOLIDARITY_2026[0].upTo),
    b2: eur(SOLIDARITY_2026[1].upTo),
  };
}

export function salaryEsNetMeta(): { title: string; description: string } {
  const w = ES_NET_WORDS;
  const pay = esNet2026({ gross: ES_NET_EXAMPLE });
  return {
    title: w.title,
    description: fmt(w.description, {
      gross: eur(ES_NET_EXAMPLE, false),
      net: eur(pay.net, false),
    }),
  };
}

export async function renderSalaryEsNet(assets: LeanAssets): Promise<string> {
  const locale = SALARY_ES_NET_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const w = ES_NET_WORDS;
  const meta = salaryEsNetMeta();
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      absoluteTitle: true,
      description: meta.description,
      path: SALARY_ES_NET_PATH,
      locale,
      locales: [locale],
    }),
  );
  const example = esNet2026({ gross: ES_NET_EXAMPLE });
  const values = esValues();
  const amounts: Record<(typeof ROWS)[number], number> = {
    gross: example.gross,
    ss: example.ss,
    irpf: example.irpf.tax,
    net: example.net,
    month12: example.month12,
    month14: example.month14,
  };
  const yearPage = (salary: number) => href(payAmountPath(`${salary}-a-year`));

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
            <form id="sn" data-e={w.form.empty} data-r={w.notes.rate} data-x={w.notes.exempt}>
              <h2>{w.form.title}</h2>
              <div class="g3">
                <label>
                  {w.form.gross}
                  <input
                    name="b"
                    inputmode="decimal"
                    autocomplete="off"
                    value={payNumber(ES_NET_EXAMPLE, locale)}
                  />
                </label>
                <label>
                  {w.form.period}
                  <select name="p">
                    <option value="y" selected>
                      {w.form.periods.year}
                    </option>
                    <option value="m">{w.form.periods.month}</option>
                  </select>
                </label>
                <label>
                  {w.form.pagas}
                  <select name="n">
                    <option value="14" selected>
                      14
                    </option>
                    <option value="12">12</option>
                  </select>
                </label>
              </div>
              <div class="g3">
                <label>
                  {w.form.children}
                  <input name="h" type="number" inputmode="numeric" min="0" max="20" value="0" />
                </label>
                <label>
                  {w.form.underThree}
                  <input name="t" type="number" inputmode="numeric" min="0" max="20" value="0" />
                </label>
                <label>
                  <input name="s" type="checkbox" />
                  {w.form.alone}
                </label>
              </div>
              <section aria-live="polite">
                <h2>{w.form.result}</h2>
                <output>
                  <dl>
                    {ROWS.map((row) => (
                      <div>
                        <dt>{w.rows[row]}</dt>
                        <dd data-k={row}>{eur(amounts[row])}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{esNetNote(example)}</p>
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
              <th>{w.tableHead.ss}</th>
              <th>{w.tableHead.irpf}</th>
              <th>{w.tableHead.month14}</th>
              <th>{w.tableHead.net}</th>
            </tr>
            {SALARIES.map((salary) => {
              const pay = esNet2026({ gross: salary });
              return (
                <tr>
                  <td>
                    {salary === SMI_2026 ? (
                      fmt(w.minimum, { salary: eur(salary, false) })
                    ) : (
                      <a href={yearPage(salary)}>{eur(salary, false)}</a>
                    )}
                  </td>
                  <td>{eur(pay.ss)}</td>
                  <td>{eur(pay.irpf.tax)}</td>
                  <td>{eur(pay.month14)}</td>
                  <td>{eur(pay.net)}</td>
                </tr>
              );
            })}
          </table>
        </section>
        <hr />
        <section class="f g1">
          <div>
            <h2>{w.ssTitle}</h2>
            <p>{fmt(w.ssIntro, values)}</p>
            <table>
              <tr>
                <th>{w.ssHead.item}</th>
                <th>{w.ssHead.rate}</th>
              </tr>
              {SS_ITEMS.map((item) => (
                <tr>
                  <td>{w.ssItems[item]}</td>
                  <td>{percent(SS_RATES_2026[item])}</td>
                </tr>
              ))}
              <tr>
                <td>{w.ssItems.total}</td>
                <td>{percent(SS_RATE_2026)}</td>
              </tr>
            </table>
            <p>{fmt(w.solidarity, values)}</p>
          </div>
          <div>
            <h2>{w.irpfTitle}</h2>
            <p>{w.irpfIntro}</p>
            <table>
              <tr>
                <th>{w.irpfHead.band}</th>
                <th>{w.irpfHead.rate}</th>
              </tr>
              {IRPF_SCALE_2026.map((band, index) => {
                const from = IRPF_SCALE_2026[index - 1]?.upTo;
                return (
                  <tr>
                    <td>
                      {from === undefined
                        ? fmt(w.bandFirst, { to: eur(band.upTo, false) })
                        : band.upTo === Infinity
                          ? fmt(w.bandTop, { from: eur(from, false) })
                          : fmt(w.band, { from: eur(from, false), to: eur(band.upTo, false) })}
                    </td>
                    <td>{percent(band.rate)}</td>
                  </tr>
                );
              })}
            </table>
          </div>
        </section>
        <hr />
        <section class="f gd">
          <h2>{w.stepsTitle}</h2>
          <ul>
            {w.steps.map((line) => (
              <li>{fmt(line, values)}</li>
            ))}
          </ul>
        </section>
        <hr />
        <section class="f q">
          <h2>{w.faqTitle}</h2>
          <div>
            {w.faq.map((item) => (
              <details>
                <summary>{fmt(item.question, values)}</summary>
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
              <a href={href(payAmountPath(MX_NET_SLUG))}>{w.mexicoLink}</a>
            </li>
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
    head: headTags({ meta: metadata, assets, scripts: [guideScripts(assets).esNet] }),
    route: `/[lang]${SALARY_ES_NET_PATH}`,
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${SALARY_ES_NET_PATH}` }],
    children: main,
  });
}

// Where scripts/lean-build.ts writes the page, under public/: beside the amount pages, at its rewritten address.
export function salaryEsNetFile(): string {
  return `_l/p/${localeSegment(SALARY_ES_NET_LOCALE)}/salary/${SALARY_ES_NET_SLUG}.html`;
}
