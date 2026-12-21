/** @jsxImportSource @/lean */
// One salary amount page (/salary-to-hourly-calculator/<amount>) as plain HTML: the words, numbers and links of
// the App Router page it replaced, written to public/_l/p by scripts/site-build/lean-build.ts (docs/page-weight/REPORT.md 5).
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { publishedLocales } from "@/i18n/publish";
import {
  amountFigures,
  amountLabel,
  amountMeta,
  HOURLY_ANSWER,
  money,
  payNumber,
  scheduleFor,
} from "@/features/salaries/lib/amount-copy";
import {
  nearbyAmounts,
  payAmountPath,
  WEEKLY_HOURS,
  type PayAmount,
} from "@/features/salaries/lib/amounts";
import { brNet2026 } from "@/features/salaries/lib/br-net";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/features/salaries/lib/br-net-words";
import { cltHour, cltMonth, CLT_WEEKS, type CltWeek } from "@/features/salaries/lib/clt";
import { PAY_PERIODS, payIn } from "@/features/salaries/lib/convert";
import { esNet2026 } from "@/features/salaries/lib/es-net";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import { CLT_WORDS, PAGAS_WORDS } from "@/features/salaries/lib/local-words";
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { AMOUNT_ROUTE, PayFields, type PayHref, Questions, renderPayPage } from "./salary-parts";
import { Fragment } from "../jsx-runtime";
import { FrNetTable } from "./salary-fr-net";
import { PaySourceLine } from "./salary-source";
import { UsLinks, UsTakeHome, usTaxAnswer } from "./salary-us";

// Brazil's table of the CLT's hourly pay on each legal week (src/features/salaries/lib/clt.ts), today's rule marked: an hour's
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

// The net pay of a page's gross, linking the calculator beside it.
function NetSection({
  words,
  slug,
  rows,
}: {
  words: { title: string; intro: string; calc: string };
  slug: string;
  rows: readonly (readonly [label: string, value: string])[];
}) {
  return (
    <section class="f g1">
      <div>
        <h2>{words.title}</h2>
        <p>{words.intro}</p>
        <p>
          <a href={slug}>{words.calc}</a>
        </p>
      </div>
      <dl class="pl">
        {rows.map(([label, value]) => (
          <Fragment>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

// Brazil's month pages: the salário líquido with no dependents (src/features/salaries/lib/br-net.ts).
function brNetSection(gross: number) {
  const pay = brNet2026({ gross });
  const { amount, rows } = BR_NET_WORDS;
  const brl = (value: number) => money(value, "pt-BR", true);
  return (
    <NetSection
      words={amount}
      slug={BR_NET_SLUG}
      rows={[
        [rows.gross, brl(pay.gross)],
        [rows.inss, brl(pay.inss)],
        [rows.irrf, brl(pay.irrf.tax)],
        [rows.net, brl(pay.net)],
      ]}
    />
  );
}

// Spain's year pages: the sueldo neto with no children (src/features/salaries/lib/es-net.ts).
function esNetSection(gross: number) {
  const pay = esNet2026({ gross });
  const { amount, rows } = ES_NET_WORDS;
  const eur = (value: number) => money(value, "es", true);
  return (
    <NetSection
      words={amount}
      slug={ES_NET_SLUG}
      rows={[
        [rows.ss, eur(pay.ss)],
        [rows.irpf, eur(pay.irpf.tax)],
        [rows.net, eur(pay.net)],
        [rows.month14, eur(pay.month14)],
      ]}
    />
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
  const t = await loadMessages(locale, "salaryCalculator");
  // A month's page is in its own language alone (src/features/salaries/lib/amounts.ts payAmountsFor).
  const locales = item.period === "month" ? [locale] : await publishedLocales(path);
  const amount = t.amount;
  const meta = amountMeta(amount, item, locale, on);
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

  const main = (href: PayHref) => (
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
        {locale === "pt-BR" && item.period === "month" ? brNetSection(item.amount) : null}
        {locale === "es" && item.period === "year" ? esNetSection(item.amount) : null}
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
              <PayFields
                tool={tool}
                locale={locale}
                item={item}
                hoursPerWeek={schedule.hoursPerWeek}
                clt={figures.clt}
              />
              <section aria-live="polite">
                <h2>{tool.result.title}</h2>
                <output></output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <Questions title={t.faqTitle} items={faq} />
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
    </Fragment>
  );

  return renderPayPage({
    locale,
    locales,
    path,
    route: AMOUNT_ROUTE,
    meta: { title: meta.title, description: meta.description, absoluteTitle: meta.absoluteTitle },
    assets,
    scripts: [assets.calc],
    main,
  });
}
