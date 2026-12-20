/** @jsxImportSource @/lean */
// One salary amount page (/salary-to-hourly-calculator/<amount>) as plain HTML: the words, numbers and links of
// the App Router page it replaced, written to public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5).
import { pageMetadata } from "@/components/site/page-metadata";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import {
  amountFigures,
  amountLabel,
  amountMeta,
  HOURLY_ANSWER,
  LOCALE_CURRENCY,
  money,
  PAY_CURRENCIES,
  payNumber,
  scheduleFor,
} from "@/lib/pay/amount-copy";
import { nearbyAmounts, payAmountPath, WEEKLY_HOURS, type PayAmount } from "@/lib/pay/amounts";
import { cltHour, cltMonth, CLT_WEEKS, type CltWeek } from "@/lib/pay/clt";
import { DEFAULT_SCHEDULE, PAY_PERIODS, payIn } from "@/lib/pay/convert";
import { CLT_WORDS, PAGAS_WORDS } from "@/lib/pay/local-words";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { ROUTES } from "@/components/site/routes";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { CltSelect } from "./salary-parts";
import { FrNetTable } from "./salary-fr-net";
import { EsNetSection } from "./salary-es-net-part";
import { NetSection } from "./salary-net-part";
import { PaySourceLine } from "./salary-source";
import { UsLinks, UsTakeHome, usTaxAnswer } from "./salary-us";

// The App Router route this page replaced, as routeTemplate() named it for analytics.
export function salaryAmountRoute(locale: Locale): string {
  const route = "/salary-to-hourly-calculator/[amount]";
  return locale === "en" ? route : `/[lang]${route}`;
}

const SCHEDULE_KEYS = ["hoursPerWeek", "daysPerWeek", "weeksPerYear"] as const;

// Brazil's table of the CLT's hourly pay on each legal week (src/lib/pay/clt.ts), today's rule marked: an hour's
// pay by the month, a month's or a year's by the hour, with overtime at the constitution's 50% minimum.
function CltTable({ item, month, today }: { item: PayAmount; month: number; today: CltWeek }) {
  const hourPage = item.period === "hour";
  const words = CLT_WORDS;
  return (
    <section class="f g1">
      <div>
        <h2>{words.title}</h2>
        <p>{hourPage ? words.introHour : words.intro}</p>
        <p>
          <a href="jornada-42-horas">{words.guide}</a>
        </p>
      </div>
      <table>
        <tr>
          <th>{words.week}</th>
          <th>{words.divisor}</th>
          <th>{hourPage ? words.month : words.hour}</th>
          {hourPage ? null : <th>{words.overtime}</th>}
        </tr>
        {CLT_WEEKS.map((week) => {
          const hour = hourPage ? item.amount : cltHour(month, week.divisor);
          return (
            <tr>
              <td>
                {words.weeks[week.hours]}
                {week === today ? <small>{words.now}</small> : null}
              </td>
              <td>{String(week.divisor)}</td>
              <td>
                {hourPage
                  ? money(cltMonth(item.amount, week.divisor), "pt-BR", false)
                  : money(hour, "pt-BR", true)}
              </td>
              {hourPage ? null : <td>{money(hour * 1.5, "pt-BR", true)}</td>}
            </tr>
          );
        })}
      </table>
    </section>
  );
}

export async function renderSalaryAmount(
  locale: Locale,
  item: PayAmount,
  assets: LeanAssets,
  // The day the page is built for: Brazil's legal week, and so its answer, changes on set days.
  on: Date = new Date(),
): Promise<string> {
  const path = payAmountPath(item.slug);
  const [t, words, published, publishedIn] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
    publishedLocales(path),
  ]);
  // A month's page is in its own language alone (src/lib/pay/amounts.ts payAmountsFor).
  const locales = item.period === "month" ? [locale] : publishedIn;
  const href = keptLinks(locale, published);
  const amount = t.amount;
  const meta = amountMeta(amount, item, locale, on);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      absoluteTitle: meta.absoluteTitle,
      description: meta.description,
      path,
      locale,
      locales,
    }),
  );
  const schedule = scheduleFor(locale);
  const figures = amountFigures(item, locale, on);
  const pay = figures.pay;
  const hourPage = item.period === "hour";
  // English pages are US pages: take-home after federal tax, and wider links (./salary-us.tsx).
  const us = locale === "en";
  const payAt = (hours: number) =>
    payIn(item.amount, item.period, { ...schedule, hoursPerWeek: hours });
  const atHours = (hours: number) =>
    hourPage ? money(payAt(hours).year, locale, false) : money(payAt(hours).hour, locale, true);
  // The table answers what this language asks first: a month where pay is quoted by the month.
  const byMonth = hourPage && HOURLY_ANSWER[locale] === "month";
  const partTime = 30;
  const values = { amount: money(item.amount, locale) };
  const partTimeQuestion = {
    hour: amount.faq.partTime.questionHour,
    month: amount.faq.partTime.questionMonth,
    year: amount.faq.partTime.questionYear,
  }[item.period];
  const faq = [
    {
      question: amount.faq.tax.question,
      answer: us ? usTaxAnswer(amount.faq.tax.answer, pay.year) : amount.faq.tax.answer,
    },
    {
      question: fmt(partTimeQuestion, values),
      answer: fmt(amount.faq.partTime.answer, {
        hours: payNumber(partTime, locale),
        answer: atHours(partTime),
      }),
    },
    // A month's page is its own month.
    ...(item.period === "month"
      ? []
      : [
          {
            question: amount.faq.month.question,
            answer: fmt(amount.faq.month.answer, { answer: money(figures.month, locale, false) }),
          },
        ]),
    ...(figures.clt ? [CLT_WORDS.faq] : []),
  ];
  const tool = t.tool;
  const inputs = {
    hoursPerWeek: { name: "h", label: tool.hours, value: schedule.hoursPerWeek },
    daysPerWeek: { name: "d", label: tool.days, value: DEFAULT_SCHEDULE.daysPerWeek },
    weeksPerYear: { name: "w", label: tool.weeks, value: DEFAULT_SCHEDULE.weeksPerYear },
  };
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, path),
  }));
  const currency = LOCALE_CURRENCY[locale];
  const otto = assets.otto.read ?? "";

  const main = (
    <Fragment>
      <header class="h">
        <p>{t.eyebrow}</p>
        <h1>{meta.question}</h1>
        <p>{meta.answer}</p>
        <p>{amount.basis}</p>
        <PaySourceLine locale={locale} item={item} />
      </header>
      <div class="w">
        {figures.clt ? <CltTable item={item} month={figures.month} today={figures.clt} /> : null}
        {locale === "fr" && item.period === "month" ? <FrNetTable item={item} /> : null}
        {locale === "pt-BR" && item.period === "month" ? <NetSection gross={item.amount} /> : null}
        {locale === "es" && item.period === "year" ? <EsNetSection gross={item.amount} /> : null}
        <section class="f g1">
          <div>
            <h2>{amount.periodsTitle}</h2>
            <dl class="pl">
              {PAY_PERIODS.map((period) => (
                <Fragment>
                  <dt>{tool.result.rows[period]}</dt>
                  <dd>{money(pay[period], locale, period === "hour")}</dd>
                  {period === "month" && locale === "es" ? (
                    <Fragment>
                      <dt data-p>{PAGAS_WORDS.row}</dt>
                      <dd>{money(pay.year / 14, locale, false)}</dd>
                    </Fragment>
                  ) : null}
                </Fragment>
              ))}
            </dl>
          </div>
          <div>
            <h2>{amount.hoursTitle}</h2>
            <table>
              <tr>
                <th>{amount.hoursHead}</th>
                <th>
                  {byMonth ? amount.hoursMonth : hourPage ? amount.hoursHour : amount.hoursYear}
                </th>
              </tr>
              {WEEKLY_HOURS.map((hours) => (
                <tr>
                  <td>{payNumber(hours, locale)}</td>
                  <td>{byMonth ? money(payAt(hours).month, locale, false) : atHours(hours)}</td>
                </tr>
              ))}
            </table>
          </div>
        </section>
        {us ? <UsTakeHome gross={pay.year} /> : null}
        <hr />
        <div class="k">
          <div>
            <form
              data-e={tool.empty}
              data-i={tool.invalid}
              data-n={tool.result.note}
              data-c={figures.clt ? CLT_WORDS.calc.rows : undefined}
              data-p={locale === "es" ? PAGAS_WORDS.row : undefined}
            >
              <h2>{amount.calcTitle}</h2>
              <div class="g3">
                <label>
                  {tool.amount}
                  <input
                    name="a"
                    placeholder={tool.amountPlaceholder}
                    value={payNumber(item.amount, locale)}
                  />
                </label>
                <label>
                  {tool.period}
                  <select name="p">
                    {PAY_PERIODS.map((period) => (
                      <option selected={period === item.period}>{tool.periods[period]}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {tool.currency}
                  <select name="c">
                    {PAY_CURRENCIES.map((code) => (
                      <option selected={code === currency}>{code}</option>
                    ))}
                  </select>
                </label>
              </div>
              {figures.clt ? <CltSelect today={figures.clt} /> : null}
              <div class="g3">
                {SCHEDULE_KEYS.map((key) => {
                  const field = (
                    <label>
                      {inputs[key].label}
                      <input
                        name={inputs[key].name}
                        value={inputs[key].value}
                        aria-describedby={key === "weeksPerYear" ? "wh" : undefined}
                      />
                    </label>
                  );
                  if (key !== "weeksPerYear") return field;
                  return (
                    <div>
                      {field}
                      <p id="wh">{tool.weeksHint}</p>
                    </div>
                  );
                })}
              </div>
              <section aria-live="polite">
                <h2>{tool.result.title}</h2>
                <output></output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <section class="f q">
          <h2>{t.faqTitle}</h2>
          <div>
            {faq.map((item) => (
              <details>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <hr />
        <section class="f n">
          <h2>{amount.nearbyTitle}</h2>
          {us ? (
            <UsLinks item={item} amount={amount} />
          ) : (
            <ul>
              {nearbyAmounts(item, 3, locale).map((other) => (
                <li>
                  <a href={other.slug}>{amountLabel(amount, other, locale)}</a>
                </li>
              ))}
            </ul>
          )}
          <p>
            <a href={href(SEO_PATHS.salaryCalculator)}>{amount.back}</a>
          </p>
        </section>
        <hr />
      </div>
      <section class="cs">
        <div>
          <img src={otto} alt={t.closing.otto} width="144" height="144" loading="lazy" />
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
    head: headTags({ meta: metadata, assets, scripts: [assets.calc] }),
    route: salaryAmountRoute(locale),
    words,
    languages,
    children: main,
  });
}

// Where scripts/lean-build.ts writes a page, under public/.
export function salaryAmountFile(locale: Locale, item: PayAmount): string {
  return `_l/p/${localeSegment(locale)}/salary/${item.slug}.html`;
}
