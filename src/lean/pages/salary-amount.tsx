/** @jsxImportSource @/lean */
// One salary amount page (/salary-to-hourly-calculator/<amount>) as plain HTML: the words, numbers and links of
// the App Router page it replaced, written to public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5).
import { pageMetadata } from "@/components/site/page-metadata";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer } from "@/i18n/pages";
import { publishedLocales, publishedPages } from "@/i18n/publish";
import {
  amountLabel,
  amountMeta,
  HOURLY_ANSWER,
  LOCALE_CURRENCY,
  money,
  PAY_CURRENCIES,
  scheduleFor,
} from "@/lib/pay/amount-copy";
import { nearbyAmounts, payAmountPath, WEEKLY_HOURS, type PayAmount } from "@/lib/pay/amounts";
import { DEFAULT_SCHEDULE, PAY_PERIODS, payIn } from "@/lib/pay/convert";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { ROUTES } from "@/components/site/routes";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";

// The App Router route this page replaced, as routeTemplate() named it for analytics.
export function salaryAmountRoute(locale: Locale): string {
  const route = "/salary-to-hourly-calculator/[amount]";
  return locale === "en" ? route : `/[lang]${route}`;
}

const SCHEDULE_KEYS = ["hoursPerWeek", "daysPerWeek", "weeksPerYear"] as const;

export async function renderSalaryAmount(
  locale: Locale,
  item: PayAmount,
  assets: LeanAssets,
): Promise<string> {
  const path = payAmountPath(item.slug);
  const [t, words, locales, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const format = formatFor(locale);
  const amount = t.amount;
  const meta = amountMeta(amount, item, locale);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: meta.title,
      description: meta.description,
      path,
      locale,
      locales,
    }),
  );
  const schedule = scheduleFor(locale);
  const pay = payIn(item.amount, item.period, schedule);
  const hourPage = item.period === "hour";
  const payAt = (hours: number) =>
    payIn(item.amount, item.period, { ...schedule, hoursPerWeek: hours });
  const atHours = (hours: number) =>
    hourPage ? money(payAt(hours).year, locale, false) : money(payAt(hours).hour, locale, true);
  // The table answers what this language asks first: a month where pay is quoted by the month.
  const byMonth = hourPage && HOURLY_ANSWER[locale] === "month";
  const partTime = 30;
  const values = { amount: money(item.amount, locale) };
  const faq = [
    { question: amount.faq.tax.question, answer: amount.faq.tax.answer },
    {
      question: fmt(
        hourPage ? amount.faq.partTime.questionHour : amount.faq.partTime.questionYear,
        values,
      ),
      answer: fmt(amount.faq.partTime.answer, {
        hours: format.number(partTime),
        answer: atHours(partTime),
      }),
    },
    {
      question: amount.faq.month.question,
      answer: fmt(amount.faq.month.answer, { answer: money(pay.month, locale, false) }),
    },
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
        <h1>{meta.title}</h1>
        <p>{meta.answer}</p>
        <p>{amount.basis}</p>
      </header>
      <div class="w">
        <section class="f g1">
          <div>
            <h2>{amount.periodsTitle}</h2>
            <dl class="pl">
              {PAY_PERIODS.map((period) => (
                <Fragment>
                  <dt>{tool.result.rows[period]}</dt>
                  <dd>{money(pay[period], locale, period === "hour")}</dd>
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
                  <td>{format.number(hours)}</td>
                  <td>{byMonth ? money(payAt(hours).month, locale, false) : atHours(hours)}</td>
                </tr>
              ))}
            </table>
          </div>
        </section>
        <hr />
        <div class="k">
          <div>
            <form data-e={tool.empty} data-i={tool.invalid} data-n={tool.result.note}>
              <h2>{amount.calcTitle}</h2>
              <div class="g3">
                <label>
                  {tool.amount}
                  <input
                    name="a"
                    placeholder={tool.amountPlaceholder}
                    value={format.number(item.amount)}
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
          <ul>
            {nearbyAmounts(item).map((other) => (
              <li>
                <a href={other.slug}>{amountLabel(amount, other, locale)}</a>
              </li>
            ))}
          </ul>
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
