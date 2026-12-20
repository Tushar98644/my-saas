/** @jsxImportSource @/lean */
// Brazil's 42-hour week guide (/pt-br/salary-to-hourly-calculator/jornada-42-horas) as plain HTML: how to work out
// the hourly pay (valor da hora) on the divisor 210 since the end of the 6x1 week, in Portuguese only, written to
// public/_l/p by scripts/lean-build.ts beside the salary amount pages.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { localeSegment } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { money } from "@/lib/pay/amount-copy";
import { payAmountPath } from "@/lib/pay/amounts";
import { cltHour, CLT_WEEKS, cltWeekOn } from "@/lib/pay/clt";
import { CLT_WORDS, WEEK_42_WORDS } from "@/lib/pay/local-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords } from "../shell";

export const SALARY_WEEK_SLUG = "jornada-42-horas";
export const SALARY_WEEK_PATH = payAmountPath(SALARY_WEEK_SLUG);
export const SALARY_WEEK_LOCALE = "pt-BR" as const;

// The example salary, and the salaries the table lists: the 2026 minimum wage (Decreto 12.797/2025) first, each
// one a monthly amount page (src/lib/pay/amounts.ts).
const EXAMPLE = 3_000;
const MINIMUM_WAGE = 1_621;
const SALARIES = [MINIMUM_WAGE, 2_000, 2_500, 3_000, 4_000, 5_000, 10_000];

function salaryWeekRoute(): string {
  return `/[lang]${SALARY_WEEK_PATH}`;
}

export async function renderSalaryWeek(assets: LeanAssets, on: Date = new Date()): Promise<string> {
  const locale = SALARY_WEEK_LOCALE;
  const [t, words, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const w = WEEK_42_WORDS;
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: w.title,
      absoluteTitle: true,
      description: w.description,
      path: SALARY_WEEK_PATH,
      locale,
      locales: [locale],
    }),
  );
  const brl = (value: number, cents = true) => money(value, locale, cents);
  const hourOn = (divisor: number, salary = EXAMPLE) => cltHour(salary, divisor);
  const values = {
    salary: brl(EXAMPLE, false),
    hour44: brl(hourOn(220)),
    hour42: brl(hourOn(210)),
    hour40: brl(hourOn(200)),
    overtime42: brl(hourOn(210) * 1.5),
  };
  const today = cltWeekOn(on);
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
        <section class="f gd">
          <h2>{w.changesTitle}</h2>
          <ul>
            {w.changes.map((line) => (
              <li>{line}</li>
            ))}
          </ul>
        </section>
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
        <section class="f gd">
          <h2>{w.stepsTitle}</h2>
          <ol>
            {w.steps.map((line) => (
              <li>{fmt(line, values)}</li>
            ))}
          </ol>
          <p>
            <a href={href(SEO_PATHS.salaryCalculator)}>{w.calcLink}</a>
          </p>
        </section>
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
                  <a href={monthPage(salary)}>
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
          <h2>{w.sourcesTitle}</h2>
          <ul>
            {w.sources.map((source) => (
              <li>
                <a href={source.href} rel="noopener">
                  {source.text}
                </a>
              </li>
            ))}
          </ul>
          <p>
            <a href={href(SEO_PATHS.salaryCalculator)}>{t.amount.back}</a>
          </p>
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
    head: headTags({ meta: metadata, assets }),
    route: salaryWeekRoute(),
    words,
    languages: [{ locale, href: `/${localeSegment(locale)}${SALARY_WEEK_PATH}` }],
    children: main,
  });
}

// Where scripts/lean-build.ts writes the page, under public/: beside the amount pages, at its rewritten address.
export function salaryWeekFile(): string {
  return `_l/p/${localeSegment(SALARY_WEEK_LOCALE)}/salary/${SALARY_WEEK_SLUG}.html`;
}
