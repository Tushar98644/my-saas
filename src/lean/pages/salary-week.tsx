/** @jsxImportSource @/lean */
// Brazil's 42-hour week guide (/pt-br/salary-to-hourly-calculator/jornada-42-horas) as plain HTML: how to work out
// the hourly pay (valor da hora) on the divisor 210 since the end of the 6x1 week, in Portuguese only, written to
// public/_l/p by scripts/site-build/lean-build.ts beside the salary amount pages.
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { money } from "@/features/salaries/lib/amount-copy";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import { cltHour, CLT_WEEKS, cltWeekOn } from "@/features/salaries/lib/clt";
import { CLT_WORDS, WEEK_42_WORDS } from "@/features/salaries/lib/local-words";
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { type PayHref, Questions, renderPayPage, SourceList, Steps } from "./salary-parts";
import { Fragment } from "../jsx-runtime";

export const SALARY_WEEK_SLUG = "jornada-42-horas";
export const SALARY_WEEK_PATH = payAmountPath(SALARY_WEEK_SLUG);
const LOCALE = "pt-BR";

// The example salary, and the salaries the table lists: the 2026 minimum wage (Decreto 12.797/2025) first, each
// one a monthly amount page (src/features/salaries/lib/amounts.ts).
const EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [MINIMUM_WAGE, 2_000, 2_500, 3_000, 4_000, 5_000, 10_000];

export async function renderSalaryWeek(assets: LeanAssets, on: Date = new Date()): Promise<string> {
  const { amount } = await loadMessages(LOCALE, "salaryCalculator");
  const w = WEEK_42_WORDS;
  const brl = (value: number, cents = true) => money(value, LOCALE, cents);
  const hourOn = (divisor: number, salary = EXAMPLE) => cltHour(salary, divisor);
  const values = {
    salary: brl(EXAMPLE, false),
    hour44: brl(hourOn(220)),
    hour42: brl(hourOn(210)),
    hour40: brl(hourOn(200)),
    overtime42: brl(hourOn(210) * 1.5),
  };
  const today = cltWeekOn(on);

  const main = (href: PayHref) => (
    <Fragment>
      <header class="h">
        <p>{w.eyebrow}</p>
        <h1>{w.h1}</h1>
        <p>{fmt(w.lead, values)}</p>
        <p>{w.updated}</p>
      </header>
      <div class="w">
        <Steps title={w.changesTitle} items={w.changes} plain />
        <hr />
        <section class="f g1">
          <div>
            <h2>{w.tableTitle}</h2>
            <p>{CLT_WORDS.intro}</p>
          </div>
          <table>
            <tr>
              <th>{CLT_WORDS.week}</th>
              <th>{CLT_WORDS.divisor}</th>
              <th>{fmt(w.tableHour, values)}</th>
            </tr>
            {CLT_WEEKS.map((week) => (
              <tr>
                <td>
                  {CLT_WORDS.weeks[week.hours]}
                  {week === today ? <small>{CLT_WORDS.now}</small> : null}
                </td>
                <td>{String(week.divisor)}</td>
                <td>{brl(hourOn(week.divisor))}</td>
              </tr>
            ))}
          </table>
        </section>
        <hr />
        <Steps title={w.stepsTitle} items={w.steps} values={values}>
          <p>
            <a href={href(SEO_PATHS.salaryCalculator)}>{w.calcLink}</a>
          </p>
        </Steps>
        <hr />
        <section class="f g1 gw">
          <h2>{w.salariesTitle}</h2>
          <table>
            <tr>
              <th>{w.salary}</th>
              {CLT_WEEKS.map((week) => (
                <th>{`${week.hours} h (÷ ${week.divisor})`}</th>
              ))}
            </tr>
            {SALARIES.map((salary) => (
              <tr>
                <td>
                  <a href={href(payAmountPath(`${salary}-a-month`))}>
                    {salary === MINIMUM_WAGE
                      ? fmt(w.minimum, { salary: brl(salary, false) })
                      : brl(salary, false)}
                  </a>
                </td>
                {CLT_WEEKS.map((week) => (
                  <td>{brl(hourOn(week.divisor, salary))}</td>
                ))}
              </tr>
            ))}
          </table>
        </section>
        <hr />
        <Questions title={w.faqTitle} items={w.faq} values={values} />
        <hr />
        <section class="f n">
          <h2>{w.sourcesTitle}</h2>
          <SourceList sources={w.sources} />
          <p>
            <a href={href(SEO_PATHS.salaryCalculator)}>{amount.back}</a>
          </p>
        </section>
        <hr />
      </div>
    </Fragment>
  );

  return renderPayPage({
    locale: LOCALE,
    path: SALARY_WEEK_PATH,
    meta: { title: w.title, description: w.description, absoluteTitle: true },
    assets,
    main,
  });
}
