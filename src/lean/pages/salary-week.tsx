/** @jsxImportSource @/lean */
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
  Beside,
  each,
  LinkLine,
  renderPayPage,
  Section,
  SourceList,
  Steps,
  Table,
} from "./salary-parts";

export const SALARY_WEEK_SLUG = "jornada-42-horas";
const LOCALE = "pt-BR";
const brl = (value: number) => money(value, LOCALE, true);
const whole = (value: number) => money(value, LOCALE, false);

// The 2026 minimum wage (Decreto 12.797/2025) comes first; each has its own amount page.
const EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [MINIMUM_WAGE, 2_000, 2_500, 3_000, 4_000, 5_000, 10_000];

export const weekCell = (week: CltWeek, today: CltWeek) => (
  <Fragment>
    {CLT_WORDS.weeks[week.hours]}
    {week === today ? <small>{CLT_WORDS.now}</small> : null}
  </Fragment>
);

export async function renderSalaryWeek(assets: LeanAssets): Promise<string> {
  const [{ amount }, { tools }] = await Promise.all([
    loadMessages(LOCALE, "salaryCalculator"),
    loadMessages(LOCALE, "freeTools"),
  ]);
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
    parent: [SEO_PATHS.salaryCalculator, tools.salaryCalculator.name],
    title: w.h1,
    lead: fmt(w.lead, values),
    updated: w.updated,
    questions: { title: w.faqTitle, items: w.faq, values },
    main: (href) => [
      <Beside>
        <Steps title={w.stepsTitle} items={w.steps} values={values}>
          <LinkLine link={[href(SEO_PATHS.salaryCalculator), w.calcLink]} />
        </Steps>
        <Steps title={w.changesTitle} items={w.changes} plain />
      </Beside>,
      <Beside>
        <Section title={w.tableTitle} intro={CLT_WORDS.intro}>
          <Table
            head={[CLT_WORDS.week, CLT_WORDS.divisor, fmt(w.tableHour, values)]}
            rows={CLT_WEEKS.map((week) => [
              weekCell(week, today),
              String(week.divisor),
              brl(cltHour(EXAMPLE, week.divisor)),
            ])}
            bars={{ column: 2, sizes: CLT_WEEKS.map(({ divisor }) => cltHour(EXAMPLE, divisor)) }}
          />
        </Section>
        <Section title={w.salariesTitle}>
          <Table
            head={[w.salary, ...CLT_WEEKS.map(({ hours, divisor }) => `${hours} h (÷ ${divisor})`)]}
            rows={SALARIES.map((salary) => [
              <a href={href(payAmountPath(`${salary}-a-month`))}>
                {salary === MINIMUM_WAGE
                  ? fmt(w.minimum, { salary: whole(salary) })
                  : whole(salary)}
              </a>,
              ...CLT_WEEKS.map(({ divisor }) => brl(cltHour(salary, divisor))),
            ])}
          />
        </Section>
      </Beside>,
      <Section title={w.sourcesTitle}>
        <SourceList sources={w.sources} />
        <LinkLine link={[href(SEO_PATHS.salaryCalculator), amount.back]} />
      </Section>,
    ],
  });
}
