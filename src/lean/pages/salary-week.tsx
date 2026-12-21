/** @jsxImportSource @/lean */
// Brazil's 42-hour week guide (/pt-br/salary-to-hourly-calculator/jornada-42-horas) as plain HTML: how to work out
// the hourly pay (valor da hora) on the divisor 210 since the end of the 6x1 week, in Portuguese only, written to
// public/_l/p by scripts/site-build/lean-build.ts beside the salary amount pages.
import { SEO_PATHS } from "@/content/paths";
import { money } from "@/features/salaries/lib/amount-copy";
import { payAmountPath } from "@/features/salaries/lib/amounts";
import { cltHour, CLT_WEEKS, cltWeekOn, type CltWeek } from "@/features/salaries/lib/clt";
import { CLT_WORDS, WEEK_42_WORDS as w } from "@/features/salaries/lib/local-words";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import type { LeanAssets } from "../assets";
import { Fragment } from "../jsx-runtime";
import {
  each,
  LinkLine,
  PayHead,
  Questions,
  renderPayPage,
  Ruled,
  SourceList,
  Steps,
  Table,
  WideTable,
} from "./salary-parts";

export const SALARY_WEEK_SLUG = "jornada-42-horas";
const LOCALE = "pt-BR";
const brl = (value: number) => money(value, LOCALE, true);
const whole = (value: number) => money(value, LOCALE, false);

// The example salary, and the salaries the table lists: the 2026 minimum wage (Decreto 12.797/2025) first, each
// one a monthly amount page (src/features/salaries/lib/amounts.ts).
const EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [MINIMUM_WAGE, 2_000, 2_500, 3_000, 4_000, 5_000, 10_000];

// A legal week in a table's first cell, today's marked.
export const weekCell = (week: CltWeek, today: CltWeek) => (
  <Fragment>
    {CLT_WORDS.weeks[week.hours]}
    {week === today ? <small>{CLT_WORDS.now}</small> : null}
  </Fragment>
);

export async function renderSalaryWeek(assets: LeanAssets): Promise<string> {
  const { amount } = await loadMessages(LOCALE, "salaryCalculator");
  const today = cltWeekOn(new Date());
  const hour42 = cltHour(EXAMPLE, 210);
  const values = {
    salary: whole(EXAMPLE),
    ...each(brl, {
      hour44: cltHour(EXAMPLE, 220),
      hour42,
      hour40: cltHour(EXAMPLE, 200),
      overtime42: hour42 * 1.5,
    }),
  };

  return renderPayPage({
    locale: LOCALE,
    path: payAmountPath(SALARY_WEEK_SLUG),
    meta: { title: w.title, description: w.description, absoluteTitle: true },
    assets,
    main: (href) => (
      <Fragment>
        <PayHead eyebrow={w.eyebrow} title={w.h1} lead={fmt(w.lead, values)} basis={w.updated} />
        <div class="w">
          <Ruled
            parts={[
              <Steps title={w.changesTitle} items={w.changes} plain />,
              <section class="f g1">
                <div>
                  <h2>{w.tableTitle}</h2>
                  <p>{CLT_WORDS.intro}</p>
                </div>
                <Table
                  head={[CLT_WORDS.week, CLT_WORDS.divisor, fmt(w.tableHour, values)]}
                  rows={CLT_WEEKS.map((week) => [
                    weekCell(week, today),
                    String(week.divisor),
                    brl(cltHour(EXAMPLE, week.divisor)),
                  ])}
                />
              </section>,
              <Steps title={w.stepsTitle} items={w.steps} values={values}>
                <LinkLine link={[href(SEO_PATHS.salaryCalculator), w.calcLink]} />
              </Steps>,
              <WideTable
                title={w.salariesTitle}
                head={[
                  w.salary,
                  ...CLT_WEEKS.map(({ hours, divisor }) => `${hours} h (÷ ${divisor})`),
                ]}
                rows={SALARIES.map((salary) => [
                  <a href={href(payAmountPath(`${salary}-a-month`))}>
                    {salary === MINIMUM_WAGE
                      ? fmt(w.minimum, { salary: whole(salary) })
                      : whole(salary)}
                  </a>,
                  ...CLT_WEEKS.map(({ divisor }) => brl(cltHour(salary, divisor))),
                ])}
                bare
              />,
              <Questions title={w.faqTitle} items={w.faq} values={values} />,
              <section class="f n">
                <h2>{w.sourcesTitle}</h2>
                <SourceList sources={w.sources} />
                <LinkLine link={[href(SEO_PATHS.salaryCalculator), amount.back]} />
              </section>,
            ]}
          />
        </div>
      </Fragment>
    ),
  });
}
