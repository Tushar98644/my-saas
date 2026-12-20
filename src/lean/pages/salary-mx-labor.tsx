/** @jsxImportSource @/lean */
// Mexico's finiquito and aguinaldo calculators (/es/salary-to-hourly-calculator/calculadora-finiquito-mexico and
// /es/…/calculadora-aguinaldo-mexico) as plain HTML: the Ley Federal del Trabajo's amounts and the ISR withheld in
// 2026 (src/lib/pay/mx-labor.ts), a worked example, the rules and sources. Spanish only, in pesos, written to
// public/_l/p by scripts/lean-build.ts; src/lean/client/mx-labor.ts runs both forms.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { localeSegment } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { payAmountPath } from "@/lib/pay/amounts";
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
} from "@/lib/pay/mx-labor";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
  MX_LABOR_LINKS,
  MX_LABOR_SOURCES,
} from "@/lib/pay/mx-labor-words";
import {
  MINIMUM_WAGE_DAY_2026,
  MINIMUM_WAGE_MONTH_2026,
  MONTH_DAYS,
  UMA_DAY_2026,
} from "@/lib/pay/mx-net";
import { MX_NET_SLUG } from "@/lib/pay/mx-net-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { guideScripts } from "./guide-parts";

export const SALARY_MX_LABOR_LOCALE = "es" as const;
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

type Source = { text: string; href: string };

function Links({
  href,
  links,
  sources,
  linksTitle,
  sourcesTitle,
}: {
  href: (path: string) => string;
  links: readonly { path: string; text: string }[];
  sources: readonly Source[];
  linksTitle: string;
  sourcesTitle: string;
}): Html {
  return (
    <section class="f n">
      <h2>{linksTitle}</h2>
      <ul>
        {links.map((link) => (
          <li>
            <a href={href(link.path)}>{link.text}</a>
          </li>
        ))}
      </ul>
      <h3>{sourcesTitle}</h3>
      <ul>
        {sources.map((source) => (
          <li>
            <a href={source.href} rel="noopener">
              {source.text}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function page({
  path,
  meta,
  assets,
  main,
}: {
  path: string;
  meta: { title: string; description: string };
  assets: LeanAssets;
  main: (href: (path: string) => string, closing: Html) => Html;
}): Promise<string> {
  const locale = SALARY_MX_LABOR_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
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
  const closing = (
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
  );
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts: [guideScripts(assets).mxLabor] }),
    route: `/[lang]${path}`,
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${path}` }],
    children: main(keptLinks(locale, published), closing),
  });
}

const NET_LINK = { path: payAmountPath(MX_NET_SLUG), text: MX_LABOR_LINKS.net };
const HUB_LINK = { path: SEO_PATHS.salaryCalculator, text: MX_LABOR_LINKS.hub };

export async function renderSalaryMxFiniquito(assets: LeanAssets): Promise<string> {
  const w = MX_FINIQUITO_WORDS;
  const values = finiquitoValues();
  // The form opens without the 20 días por año: the law gives them only in some dismissals (art. 49-52), so the
  // reader adds them; the worked example below still shows them (owner's call, 2026-12-16).
  const pay = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, twenty: false });
  if (!pay) throw new Error("finiquito example: invalid dates");
  const amounts = finiquitoAmounts(pay);
  const example = FINIQUITO_EXAMPLE;
  return page({
    path: SALARY_MX_FINIQUITO_PATH,
    meta: salaryMxFiniquitoMeta(),
    assets,
    main: (href, closing) => (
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
          <section class="f gd">
            <h2>{fmt(w.exampleTitle, values)}</h2>
            <p>{fmt(w.exampleIntro, values)}</p>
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
          <Links
            href={href}
            links={[
              { path: SALARY_MX_AGUINALDO_PATH, text: MX_LABOR_LINKS.aguinaldo },
              NET_LINK,
              HUB_LINK,
            ]}
            sources={Object.values(MX_LABOR_SOURCES)}
            linksTitle={w.linksTitle}
            sourcesTitle={w.sourcesTitle}
          />
          <hr />
        </div>
        {closing}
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
  return page({
    path: SALARY_MX_AGUINALDO_PATH,
    meta: salaryMxAguinaldoMeta(),
    assets,
    main: (href, closing) => (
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
          <Links
            href={href}
            links={[
              { path: SALARY_MX_FINIQUITO_PATH, text: MX_LABOR_LINKS.finiquito },
              NET_LINK,
              HUB_LINK,
            ]}
            sources={[s.lft, s.lisr, s.rlisr, s.uma, s.minimum, s.profedet]}
            linksTitle={w.linksTitle}
            sourcesTitle={w.sourcesTitle}
          />
          <hr />
        </div>
        {closing}
      </Fragment>
    ),
  });
}

// Where scripts/lean-build.ts writes the pages, under public/: beside the amount pages, at their rewritten addresses.
export function salaryMxFiniquitoFile(): string {
  return `_l/p/${localeSegment(SALARY_MX_LABOR_LOCALE)}/salary/${MX_FINIQUITO_SLUG}.html`;
}
export function salaryMxAguinaldoFile(): string {
  return `_l/p/${localeSegment(SALARY_MX_LABOR_LOCALE)}/salary/${MX_AGUINALDO_SLUG}.html`;
}
