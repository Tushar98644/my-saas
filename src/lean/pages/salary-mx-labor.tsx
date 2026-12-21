/** @jsxImportSource @/lean */
// Mexico's finiquito and aguinaldo calculators (/es/salary-to-hourly-calculator/calculadora-finiquito-mexico and
// /es/…/calculadora-aguinaldo-mexico) as plain HTML: the Ley Federal del Trabajo's amounts and the ISR withheld in
// 2026 (src/features/salaries/lib/mx-labor.ts), a worked example, the rules and sources. Spanish only, in pesos, written to
// public/_l/p by scripts/site-build/lean-build.ts; src/lean/client/mx-labor.ts runs both forms.
import { fmt } from "@/i18n/fmt";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import {
  AGUINALDO_EXAMPLE,
  AGUINALDO_EXEMPT_2026,
  FINIQUITO_EXAMPLE,
  mxAguinaldo2026,
  mxFiniquito2026,
  PREMIUM_EXEMPT_2026,
  SENIORITY_CAP_2026,
  SEPARATION_EXEMPT_2026,
  tariff2026,
  vacationDays,
  type FiniquitoInput,
  type MxFiniquito,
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
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { Links, mxn, type PayHref, Questions, renderPayPage, Steps } from "./salary-parts";
import { Fragment } from "../jsx-runtime";

const LOCALE = "es";
export const SALARY_MX_FINIQUITO_PATH = payAmountPath(MX_FINIQUITO_SLUG);
export const SALARY_MX_AGUINALDO_PATH = payAmountPath(MX_AGUINALDO_SLUG);

const HALF_YEAR = 182;
const AGUINALDO_SALARIES = [
  MINIMUM_WAGE_MONTH_2026,
  10_000,
  12_000,
  15_000,
  20_000,
  25_000,
  30_000,
  40_000,
  50_000,
  80_000,
];
const FINIQUITO_ROWS = [
  "salary",
  "aguinaldo",
  "vacation",
  "premium",
  "seniority",
  "indemnity",
  "twenty",
  "gross",
  "tax",
  "imss",
  "net",
] as const;
const AGUINALDO_ROWS = ["daily", "gross", "exempt", "taxed", "isr", "net"] as const;

const decimal = (value: number, digits: number) =>
  new Intl.NumberFormat("es-MX", { maximumFractionDigits: digits }).format(value);
const isoDay = (iso: string) => iso.split("-").reverse().join("/");

// A finiquito's amounts by result row, for the page and its script.
export function finiquitoAmounts(
  pay: MxFiniquito,
): Record<(typeof FINIQUITO_ROWS)[number], number> {
  return { ...pay.items, gross: pay.gross, tax: pay.tax, imss: pay.imss, net: pay.net };
}

// The sentence under the finiquito: seniority, the daily salaries and the year's vacation, and why a resignation
// has no prima de antigüedad.
export function finiquitoNote(pay: MxFiniquito, reason: FiniquitoInput["reason"]): string {
  const notes = MX_FINIQUITO_WORDS.notes;
  const line = fmt(notes.years, {
    years: pay.years,
    yearDays: pay.yearDays,
    daily: mxn(pay.daily),
    integrated: mxn(pay.integrated),
    vacationDays: pay.vacationDays,
  });
  return reason === "renuncia" && !pay.seniorityApplies ? `${line} ${notes.noSeniority}` : line;
}

function finiquitoExample() {
  const pay = mxFiniquito2026(FINIQUITO_EXAMPLE);
  const resign = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, reason: "renuncia" });
  if (!pay || !resign) throw new Error("finiquito example: invalid dates");
  return { pay, resign };
}

function finiquitoValues() {
  const { pay, resign } = finiquitoExample();
  return {
    monthly: mxn(FINIQUITO_EXAMPLE.monthly, false),
    start: isoDay(FINIQUITO_EXAMPLE.start),
    end: isoDay(FINIQUITO_EXAMPLE.end),
    pending: FINIQUITO_EXAMPLE.pending ?? 0,
    daily: mxn(pay.daily),
    integrated: mxn(pay.integrated),
    vacationDays: pay.vacationDays,
    yearDays: pay.yearDays,
    aguinaldoShare: pay.aguinaldoShare,
    exact: decimal(pay.exact, 4),
    exemptYears: pay.exemptYears,
    seniorityBase: mxn(pay.seniorityBase),
    cap: mxn(SENIORITY_CAP_2026),
    salary: mxn(pay.items.salary),
    aguinaldo: mxn(pay.items.aguinaldo),
    vacation: mxn(pay.items.vacation),
    premium: mxn(pay.items.premium),
    seniority: mxn(pay.items.seniority),
    indemnity: mxn(pay.items.indemnity),
    twenty: mxn(pay.items.twenty),
    exemptAguinaldo: mxn(pay.exempt.aguinaldo),
    exemptPremium: mxn(pay.exempt.premium),
    exemptSeparation: mxn(pay.exempt.separation),
    tax: mxn(pay.tax),
    imss: mxn(pay.imss),
    gross: mxn(pay.gross),
    net: mxn(pay.net),
    resignGross: mxn(resign.gross),
    resignNet: mxn(resign.net),
    uma: mxn(UMA_DAY_2026),
    minimumDay: mxn(MINIMUM_WAGE_DAY_2026),
    exemptAguinaldoMax: mxn(AGUINALDO_EXEMPT_2026),
    exemptPremiumMax: mxn(PREMIUM_EXEMPT_2026),
    exemptSeparationMax: mxn(SEPARATION_EXEMPT_2026),
  };
}

function aguinaldoValues() {
  const pay = mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE });
  const half = mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE, worked: HALF_YEAR });
  const month = (pay.taxed / 365) * MONTH_DAYS;
  const extra = tariff2026(AGUINALDO_EXAMPLE + month) - tariff2026(AGUINALDO_EXAMPLE);
  return {
    monthly: mxn(AGUINALDO_EXAMPLE, false),
    daily: mxn(pay.daily),
    gross: mxn(pay.gross),
    exempt: mxn(AGUINALDO_EXEMPT_2026),
    taxed: mxn(pay.taxed),
    month: mxn(month),
    extra: mxn(extra),
    rate: `${decimal((extra / month) * 100, 2)}%`,
    isr: mxn(pay.isr),
    isr96: mxn(pay.isr96),
    net: mxn(pay.net),
    halfGross: mxn(half.gross),
    halfNet: mxn(half.net),
    umaDay: mxn(UMA_DAY_2026),
    uma: mxn(UMA_DAY_2026),
  };
}

export function salaryMxFiniquitoMeta(): { title: string; description: string } {
  const w = MX_FINIQUITO_WORDS;
  const { pay } = finiquitoExample();
  return {
    title: w.title,
    description: fmt(w.description, {
      monthly: mxn(FINIQUITO_EXAMPLE.monthly, false),
      net: mxn(pay.net, false),
    }),
  };
}

export function salaryMxAguinaldoMeta(): { title: string; description: string } {
  const w = MX_AGUINALDO_WORDS;
  const pay = mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE });
  return {
    title: w.title,
    description: fmt(w.description, { monthly: mxn(AGUINALDO_EXAMPLE, false), net: mxn(pay.net) }),
  };
}

// The aguinaldo's note: the art. 96 comparison, or why nothing is withheld, and the deadline.
export function aguinaldoNote(pay: ReturnType<typeof mxAguinaldo2026>): string {
  const w = MX_AGUINALDO_WORDS;
  const line =
    pay.isr > 0
      ? fmt(w.notes.isr96, { isr96: mxn(pay.isr96) })
      : fmt(w.notes.free, { exempt: mxn(AGUINALDO_EXEMPT_2026) });
  return `${line} ${w.deadline}`;
}

// The other calculator of the two, then the sueldo neto calculator and the hub.
const linksTo = (href: PayHref, other: { path: string; text: string }) =>
  [
    other,
    { path: payAmountPath(MX_NET_SLUG), text: MX_LABOR_LINKS.net },
    { path: SEO_PATHS.salaryCalculator, text: MX_LABOR_LINKS.hub },
  ].map((link) => ({ href: href(link.path), text: link.text }));

export async function renderSalaryMxFiniquito(assets: LeanAssets): Promise<string> {
  const w = MX_FINIQUITO_WORDS;
  const values = finiquitoValues();
  // The form opens without the 20 días por año: the law gives them only in some dismissals (art. 49-52), so the
  // reader adds them; the worked example below still shows them (owner's call, 2026-12-16).
  const pay = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, twenty: false });
  if (!pay) throw new Error("finiquito example: invalid dates");
  const amounts = finiquitoAmounts(pay);
  const example = FINIQUITO_EXAMPLE;
  return renderPayPage({
    locale: LOCALE,
    path: SALARY_MX_FINIQUITO_PATH,
    meta: { ...salaryMxFiniquitoMeta(), absoluteTitle: true },
    assets,
    scripts: [assets.scripts.mxLabor],
    main: (href) => (
      <Fragment>
        <header class="h">
          <p>{w.eyebrow}</p>
          <h1>{w.h1}</h1>
          <p>{fmt(w.lead, values)}</p>
          <p>{fmt(w.updated, values)}</p>
        </header>
        <div class="w">
          <div class="k">
            <div>
              <form
                id="fq"
                data-e={w.form.empty}
                data-y={w.notes.years}
                data-n={w.notes.noSeniority}
              >
                <h2>{w.form.title}</h2>
                <div class="g3">
                  <label>
                    {w.form.monthly}
                    <input
                      name="m"
                      inputmode="decimal"
                      autocomplete="off"
                      value={example.monthly.toLocaleString("es-MX")}
                    />
                  </label>
                  <label>
                    {w.form.start}
                    <input name="s" type="date" value={example.start} />
                  </label>
                  <label>
                    {w.form.end}
                    <input name="e" type="date" value={example.end} />
                  </label>
                </div>
                <div class="g3">
                  <label>
                    {w.form.reason}
                    <select name="r">
                      <option value="renuncia">{w.form.reasons.renuncia}</option>
                      <option value="despido" selected>
                        {w.form.reasons.despido}
                      </option>
                      <option value="justificado">{w.form.reasons.justificado}</option>
                    </select>
                  </label>
                  <label>
                    {w.form.twenty}
                    <select name="t">
                      <option value="0" selected>
                        {w.form.twentyOptions.no}
                      </option>
                      <option value="1">{w.form.twentyOptions.yes}</option>
                    </select>
                  </label>
                  <label>
                    {w.form.pending}
                    <input
                      name="p"
                      type="number"
                      inputmode="numeric"
                      min="0"
                      max="60"
                      value={String(example.pending ?? 0)}
                    />
                  </label>
                </div>
                <div class="g3">
                  <label>
                    {w.form.pendingVacation}
                    <input name="v" type="number" inputmode="numeric" min="0" max="200" value="0" />
                  </label>
                  <label>
                    {w.form.aguinaldoDays}
                    <input
                      name="a"
                      type="number"
                      inputmode="numeric"
                      min="15"
                      max="90"
                      value="15"
                    />
                  </label>
                  <label>
                    {w.form.premium}
                    <input
                      name="q"
                      type="number"
                      inputmode="numeric"
                      min="25"
                      max="200"
                      value="25"
                    />
                  </label>
                </div>
                <section aria-live="polite">
                  <h2>{w.form.result}</h2>
                  <output>
                    <dl>
                      {FINIQUITO_ROWS.map((row) => (
                        <div>
                          <dt>{w.rows[row]}</dt>
                          <dd data-k={row}>{mxn(amounts[row])}</dd>
                        </div>
                      ))}
                    </dl>
                    <p>{finiquitoNote(pay, example.reason)}</p>
                  </output>
                </section>
              </form>
            </div>
          </div>
          <hr />
          <Steps
            title={fmt(w.exampleTitle, values)}
            intro={fmt(w.exampleIntro, values)}
            items={w.exampleSteps}
            values={values}
          />
          <hr />
          <section class="f g1 gw">
            <div>
              <h2>{w.rulesTitle}</h2>
              <p>{w.rulesIntro}</p>
            </div>
            <table>
              <tr>
                <th>{w.rulesHead.item}</th>
                <th>{w.rulesHead.resign}</th>
                <th>{w.rulesHead.fired}</th>
                <th>{w.rulesHead.law}</th>
              </tr>
              {w.rules.map((rule) => (
                <tr>
                  <td>{rule.item}</td>
                  <td>{rule.resign}</td>
                  <td>{rule.fired}</td>
                  <td>{rule.law}</td>
                </tr>
              ))}
            </table>
          </section>
          <hr />
          <section class="f g1">
            <div>
              <h2>{w.vacationTitle}</h2>
              <p>{w.vacationIntro}</p>
              <table>
                <tr>
                  <th>{w.vacationHead.years}</th>
                  <th>{w.vacationHead.days}</th>
                </tr>
                {w.vacationRows.map((row) => (
                  <tr>
                    <td>{row.years}</td>
                    <td>{vacationDays(row.year)}</td>
                  </tr>
                ))}
              </table>
            </div>
            <div>
              <h2>{w.isrTitle}</h2>
              <p>{fmt(w.isrIntro, values)}</p>
              <table>
                <tr>
                  <th>{w.isrHead.item}</th>
                  <th>{w.isrHead.exempt}</th>
                  <th>{w.isrHead.amount}</th>
                </tr>
                <tr>
                  <td>{w.isrRows.aguinaldo}</td>
                  <td>{w.isrUma.aguinaldo}</td>
                  <td>{mxn(AGUINALDO_EXEMPT_2026)}</td>
                </tr>
                <tr>
                  <td>{w.isrRows.premium}</td>
                  <td>{w.isrUma.premium}</td>
                  <td>{mxn(PREMIUM_EXEMPT_2026)}</td>
                </tr>
                <tr>
                  <td>{w.isrRows.separation}</td>
                  <td>{w.isrUma.separation}</td>
                  <td>{fmt(w.isrYear, { amount: mxn(SEPARATION_EXEMPT_2026) })}</td>
                </tr>
              </table>
              <p>{w.isrMethod}</p>
              <p>{w.limits}</p>
            </div>
          </section>
          <hr />
          <Questions title={w.faqTitle} items={w.faq} values={values} />
          <hr />
          <Links
            title={w.linksTitle}
            links={linksTo(href, {
              path: SALARY_MX_AGUINALDO_PATH,
              text: MX_LABOR_LINKS.aguinaldo,
            })}
            sourcesTitle={w.sourcesTitle}
            sources={Object.values(MX_LABOR_SOURCES)}
          />
          <hr />
        </div>
      </Fragment>
    ),
  });
}

export async function renderSalaryMxAguinaldo(assets: LeanAssets): Promise<string> {
  const w = MX_AGUINALDO_WORDS;
  const values = aguinaldoValues();
  const pay = mxAguinaldo2026({ monthly: AGUINALDO_EXAMPLE });
  const amounts: Record<(typeof AGUINALDO_ROWS)[number], number> = {
    daily: pay.daily,
    gross: pay.gross,
    exempt: pay.exempt,
    taxed: pay.taxed,
    isr: pay.isr,
    net: pay.net,
  };
  const s = MX_LABOR_SOURCES;
  return renderPayPage({
    locale: LOCALE,
    path: SALARY_MX_AGUINALDO_PATH,
    meta: { ...salaryMxAguinaldoMeta(), absoluteTitle: true },
    assets,
    scripts: [assets.scripts.mxLabor],
    main: (href) => (
      <Fragment>
        <header class="h">
          <p>{w.eyebrow}</p>
          <h1>{w.h1}</h1>
          <p>{fmt(w.lead, values)}</p>
          <p>{fmt(w.updated, values)}</p>
        </header>
        <div class="w">
          <div class="k">
            <div>
              <form
                id="ag"
                data-e={w.form.empty}
                data-i={w.notes.isr96}
                data-f={fmt(w.notes.free, values)}
                data-d={w.deadline}
              >
                <h2>{w.form.title}</h2>
                <div class="g3">
                  <label>
                    {w.form.monthly}
                    <input
                      name="m"
                      inputmode="decimal"
                      autocomplete="off"
                      value={AGUINALDO_EXAMPLE.toLocaleString("es-MX")}
                    />
                  </label>
                  <label>
                    {w.form.days}
                    <input
                      name="d"
                      type="number"
                      inputmode="numeric"
                      min="15"
                      max="90"
                      value="15"
                    />
                  </label>
                  <label>
                    {w.form.worked}
                    <input
                      name="w"
                      type="number"
                      inputmode="numeric"
                      min="1"
                      max="365"
                      value="365"
                    />
                  </label>
                </div>
                <section aria-live="polite">
                  <h2>{w.form.result}</h2>
                  <output>
                    <dl>
                      {AGUINALDO_ROWS.map((row) => (
                        <div>
                          <dt>{w.rows[row]}</dt>
                          <dd data-k={row}>{mxn(amounts[row])}</dd>
                        </div>
                      ))}
                    </dl>
                    <p>{aguinaldoNote(pay)}</p>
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
              <h2>{w.tableTitle}</h2>
              <p>{w.tableIntro}</p>
            </div>
            <table>
              <tr>
                <th>{w.tableHead.monthly}</th>
                <th>{w.tableHead.gross}</th>
                <th>{w.tableHead.isr}</th>
                <th>{w.tableHead.net}</th>
              </tr>
              {AGUINALDO_SALARIES.map((salary) => {
                const row = mxAguinaldo2026({ monthly: salary });
                return (
                  <tr>
                    <td>
                      {salary === MINIMUM_WAGE_MONTH_2026
                        ? fmt(w.minimum, { salary: mxn(salary) })
                        : mxn(salary, false)}
                    </td>
                    <td>{mxn(row.gross)}</td>
                    <td>{mxn(row.isr)}</td>
                    <td>{mxn(row.net)}</td>
                  </tr>
                );
              })}
            </table>
          </section>
          <hr />
          <section class="f g1 gw">
            <div>
              <h2>{w.rulesTitle}</h2>
              <p>{w.isrMethod}</p>
            </div>
            <table>
              <tr>
                <th>{w.rulesHead.item}</th>
                <th>{w.rulesHead.value}</th>
                <th>{w.rulesHead.law}</th>
              </tr>
              {w.rules.map((rule) => (
                <tr>
                  <td>{rule.item}</td>
                  <td>{fmt(rule.value, values)}</td>
                  <td>{rule.law}</td>
                </tr>
              ))}
            </table>
          </section>
          <hr />
          <Questions title={w.faqTitle} items={w.faq} values={values} />
          <hr />
          <Links
            title={w.linksTitle}
            links={linksTo(href, {
              path: SALARY_MX_FINIQUITO_PATH,
              text: MX_LABOR_LINKS.finiquito,
            })}
            sourcesTitle={w.sourcesTitle}
            sources={[s.lft, s.lisr, s.rlisr, s.uma, s.minimum, s.profedet]}
          />
          <hr />
        </div>
      </Fragment>
    ),
  });
}
