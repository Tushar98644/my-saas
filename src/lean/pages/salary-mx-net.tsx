/** @jsxImportSource @/lean */
// Mexico's sueldo neto calculator (/es/salary-to-hourly-calculator/calculadora-sueldo-neto-mexico) as plain HTML:
// monthly gross to net pay with the 2026 ISR tariff, the subsidio para el empleo and the worker's IMSS quotas
// (src/lib/pay/mx-net.ts), a worked example, a table of common salaries and the tables themselves. Spanish only,
// in pesos, written to public/_l/p by scripts/lean-build.ts; src/lean/client/mx-net.ts runs the form.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { localeSegment } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { payAmountPath } from "@/lib/pay/amounts";
import { ES_NET_SLUG } from "@/lib/pay/es-net-words";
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
  type MxNet,
} from "@/lib/pay/mx-net";
import { MX_AGUINALDO_SLUG, MX_FINIQUITO_SLUG, MX_LABOR_LINKS } from "@/lib/pay/mx-labor-words";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/lib/pay/mx-net-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { guideScripts } from "./guide-parts";

export const SALARY_MX_NET_SLUG = MX_NET_SLUG;
export const SALARY_MX_NET_PATH = payAmountPath(SALARY_MX_NET_SLUG);
export const SALARY_MX_NET_LOCALE = "es" as const;

// The example salary, and the monthly salaries the table lists, the 2026 minimum wage over a month first.
export const MX_NET_EXAMPLE = 10_000;
const SALARIES = [
  MINIMUM_WAGE_MONTH_2026,
  10_000,
  12_000,
  15_000,
  18_000,
  20_000,
  25_000,
  30_000,
  35_000,
  40_000,
  50_000,
  60_000,
  80_000,
  100_000,
];
const ROWS = ["gross", "isr", "subsidy", "tax", "imss", "net"] as const;
const IMSS_ITEMS = ["cash", "pensioners", "disability", "retirement"] as const;

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const MXN_ROUND = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
  useGrouping: "always",
});
const mxn = (value: number, cents = true) => (cents ? MXN : MXN_ROUND).format(value);
const percent = (rate: number) =>
  `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 3 }).format(rate * 100)}%`;

// The sentences under the result: the minimum wage's rule, or the SBC and the subsidio.
export function mxNetNote(pay: MxNet): string {
  const notes = MX_NET_WORDS.notes;
  if (pay.minimum) return fmt(notes.minimum, { minimum: mxn(MINIMUM_WAGE_MONTH_2026) });
  const lines = [fmt(notes.sbc, { sbc: mxn(pay.imss.sbc) })];
  if (pay.subsidy > 0) lines.push(fmt(notes.subsidy, { subsidy: mxn(pay.subsidy) }));
  return lines.join(" ");
}

function mxValues() {
  const pay = mxNet2026({ gross: MX_NET_EXAMPLE });
  let row: (typeof ISR_2026)[number] = ISR_2026[0];
  for (const next of ISR_2026) if (MX_NET_EXAMPLE >= next.from) row = next;
  return {
    gross: mxn(MX_NET_EXAMPLE, false),
    net: mxn(pay.net),
    isr: mxn(pay.isr),
    tax: mxn(pay.tax),
    imss: mxn(pay.imss.quota),
    sbc: mxn(pay.imss.sbc),
    daily: mxn(MX_NET_EXAMPLE / MONTH_DAYS),
    factor: new Intl.NumberFormat("es-MX", { maximumFractionDigits: 4 }).format(SBC_FACTOR),
    imssRate: percent(IMSS_RATE_2026),
    from: mxn(row.from),
    fixed: mxn(row.fixed),
    rate: percent(row.rate),
    subsidy: mxn(SUBSIDY_AMOUNT_2026),
    subsidyUpTo: mxn(SUBSIDY_2026.upTo),
    uma: mxn(UMA_MONTH_2026),
    ceiling: mxn(IMSS_2026.ceiling * UMA_DAY_2026),
    excessFrom: mxn(IMSS_2026.excessFrom * UMA_DAY_2026),
    minimum: mxn(MINIMUM_WAGE_MONTH_2026),
    minimumDay: mxn(MINIMUM_WAGE_DAY_2026),
  };
}

export function salaryMxNetMeta(): { title: string; description: string } {
  const w = MX_NET_WORDS;
  const pay = mxNet2026({ gross: MX_NET_EXAMPLE });
  return {
    title: w.title,
    description: fmt(w.description, { gross: mxn(MX_NET_EXAMPLE, false), net: mxn(pay.net) }),
  };
}

export async function renderSalaryMxNet(assets: LeanAssets): Promise<string> {
  const locale = SALARY_MX_NET_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const w = MX_NET_WORDS;
  const meta = salaryMxNetMeta();
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      absoluteTitle: true,
      description: meta.description,
      path: SALARY_MX_NET_PATH,
      locale,
      locales: [locale],
    }),
  );
  const example = mxNet2026({ gross: MX_NET_EXAMPLE });
  const values = mxValues();
  const amounts: Record<(typeof ROWS)[number], number> = {
    gross: example.gross,
    isr: example.isr,
    subsidy: example.subsidy,
    tax: example.tax,
    imss: example.imss.quota,
    net: example.net,
  };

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
              id="sm"
              data-e={w.form.empty}
              data-m={fmt(w.notes.minimum, values)}
              data-b={w.notes.sbc}
              data-s={w.notes.subsidy}
            >
              <h2>{w.form.title}</h2>
              <label>
                {w.form.gross}
                <input
                  name="b"
                  inputmode="decimal"
                  autocomplete="off"
                  value={MX_NET_EXAMPLE.toLocaleString("es-MX")}
                />
              </label>
              <section aria-live="polite">
                <h2>{w.form.result}</h2>
                <output>
                  <dl>
                    {ROWS.map((row) => (
                      <div>
                        <dt>{w.rows[row]}</dt>
                        <dd data-k={row}>{mxn(amounts[row])}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{mxNetNote(example)}</p>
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
              <th>{w.tableHead.tax}</th>
              <th>{w.tableHead.imss}</th>
              <th>{w.tableHead.net}</th>
            </tr>
            {SALARIES.map((salary) => {
              const pay = mxNet2026({ gross: salary });
              return (
                <tr>
                  <td>
                    {salary === MINIMUM_WAGE_MONTH_2026
                      ? fmt(w.minimum, { salary: mxn(salary) })
                      : mxn(salary, false)}
                  </td>
                  <td>{mxn(pay.tax)}</td>
                  <td>{mxn(pay.imss.quota)}</td>
                  <td>{mxn(pay.net)}</td>
                </tr>
              );
            })}
          </table>
        </section>
        <hr />
        <section class="f g1 gw">
          <div>
            <h2>{w.isrTitle}</h2>
            <p>{w.isrIntro}</p>
          </div>
          <table>
            <tr>
              <th>{w.isrHead.from}</th>
              <th>{w.isrHead.to}</th>
              <th>{w.isrHead.fixed}</th>
              <th>{w.isrHead.rate}</th>
            </tr>
            {ISR_2026.map((row, index) => {
              const next = ISR_2026[index + 1];
              return (
                <tr>
                  <td>{mxn(row.from)}</td>
                  <td>{next ? mxn(Math.round((next.from - 0.01) * 100) / 100) : w.onwards}</td>
                  <td>{mxn(row.fixed)}</td>
                  <td>{percent(row.rate)}</td>
                </tr>
              );
            })}
          </table>
        </section>
        <hr />
        <section class="f g1">
          <div>
            <h2>{w.subsidyTitle}</h2>
            <p>{fmt(w.subsidyText, values)}</p>
          </div>
          <div>
            <h2>{w.imssTitle}</h2>
            <p>{fmt(w.imssIntro, values)}</p>
            <table>
              <tr>
                <th>{w.imssHead.item}</th>
                <th>{w.imssHead.rate}</th>
              </tr>
              <tr>
                <td>{fmt(w.imssItems.excess, values)}</td>
                <td>{percent(IMSS_2026.excess)}</td>
              </tr>
              {IMSS_ITEMS.map((item) => (
                <tr>
                  <td>{w.imssItems[item]}</td>
                  <td>{percent(IMSS_2026[item])}</td>
                </tr>
              ))}
            </table>
          </div>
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
              <a href={href(payAmountPath(ES_NET_SLUG))}>{w.spainLink}</a>
            </li>
            <li>
              <a href={href(payAmountPath(MX_FINIQUITO_SLUG))}>{MX_LABOR_LINKS.finiquito}</a>
            </li>
            <li>
              <a href={href(payAmountPath(MX_AGUINALDO_SLUG))}>{MX_LABOR_LINKS.aguinaldo}</a>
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
    head: headTags({ meta: metadata, assets, scripts: [guideScripts(assets).mxNet] }),
    route: `/[lang]${SALARY_MX_NET_PATH}`,
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${SALARY_MX_NET_PATH}` }],
    children: main,
  });
}

// Where scripts/lean-build.ts writes the page, under public/: beside the amount pages, at its rewritten address.
export function salaryMxNetFile(): string {
  return `_l/p/${localeSegment(SALARY_MX_NET_LOCALE)}/salary/${SALARY_MX_NET_SLUG}.html`;
}
