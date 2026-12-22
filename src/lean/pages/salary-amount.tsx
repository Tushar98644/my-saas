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
import { payIn } from "@/features/salaries/lib/convert";
import { esNet2026 } from "@/features/salaries/lib/es-net";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import { CLT_WORDS } from "@/features/salaries/lib/local-words";
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import type { Child } from "../jsx-runtime";
import { FrNetTable } from "./salary-fr-net";
import {
  AMOUNT_ROUTE,
  Beside,
  Calculator,
  each,
  LinkLine,
  LinkList,
  Pairs,
  payForm,
  Questions,
  renderPayPage,
  Section,
  Table,
  type Pair,
} from "./salary-parts";
import { PaySourceLine } from "./salary-source";
import { UsLinks, UsTakeHome, usTaxAnswer } from "./salary-us";
import { SALARY_WEEK_SLUG, weekCell } from "./salary-week";

// Brazil's table of the CLT's hourly pay on each legal week (src/features/salaries/lib/clt.ts), today's rule marked: an hour's
// pay by the month, a month's or a year's by the hour, with overtime at the constitution's 50% minimum.
function CltTable({ item, month, today }: { item: PayAmount; month: number; today: CltWeek }) {
  const hourPage = item.period === "hour";
  const w = CLT_WORDS;
  const cells = ({ divisor }: CltWeek) => {
    if (hourPage) return [money(cltMonth(item.amount, divisor), "pt-BR", false)];
    const hour = cltHour(month, divisor);
    return [money(hour, "pt-BR", true), money(hour * 1.5, "pt-BR", true)];
  };
  return (
    <Section title={w.title} intro={hourPage ? w.introHour : w.intro}>
      <Table
        head={[w.week, w.divisor, ...(hourPage ? [w.month] : [w.hour, w.overtime])]}
        rows={CLT_WEEKS.map((week) => [
          weekCell(week, today),
          String(week.divisor),
          ...cells(week),
        ])}
      />
      <LinkLine link={[SALARY_WEEK_SLUG, w.guide]} />
      {item.period === "month" ? null : <PaySourceLine locale="pt-BR" item={item} />}
    </Section>
  );
}

// The net pay of a page's gross, linking the calculator beside it.
function NetSection({
  words,
  slug,
  rows,
  children,
}: {
  words: { title: string; intro: string; calc: string };
  slug: string;
  rows: readonly Pair[];
  children?: Child;
}) {
  return (
    <Section title={words.title} intro={words.intro}>
      <Pairs rows={rows} />
      <LinkLine link={[slug, words.calc]} />
      {children}
    </Section>
  );
}

// Brazil's month pages: the salário líquido with no dependents (src/features/salaries/lib/br-net.ts).
function BrNetSection({ item }: { item: PayAmount }) {
  const gross = item.amount;
  const { inss, irrf, net } = brNet2026({ gross });
  const { amount, rows } = BR_NET_WORDS;
  const pay = each((value) => money(value, "pt-BR", true), { gross, inss, irrf: irrf.tax, net });
  const keys = ["gross", "inss", "irrf", "net"] as const;
  return (
    <NetSection words={amount} slug={BR_NET_SLUG} rows={keys.map((k) => [rows[k], pay[k]])}>
      <PaySourceLine locale="pt-BR" item={item} />
    </NetSection>
  );
}

// Spain's year pages: the sueldo neto with no children (src/features/salaries/lib/es-net.ts).
function EsNetSection({ item }: { item: PayAmount }) {
  const { ss, irpf, net, month14 } = esNet2026({ gross: item.amount });
  const { amount, rows } = ES_NET_WORDS;
  const pay = each((value) => money(value, "es", true), { ss, irpf: irpf.tax, net, month14 });
  const keys = ["ss", "irpf", "net", "month14"] as const;
  return (
    <NetSection words={amount} slug={ES_NET_SLUG} rows={keys.map((k) => [rows[k], pay[k]])}>
      <PaySourceLine locale="es" item={item} />
    </NetSection>
  );
}

export async function renderSalaryAmount(
  locale: Locale,
  item: PayAmount,
  assets: LeanAssets,
): Promise<string> {
  // Brazil's legal week, and so its answer, changes on set days: the page is for the day it is built.
  const on = new Date();
  const path = payAmountPath(item.slug);
  const [t, { tools }] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    loadMessages(locale, "freeTools"),
  ]);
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

  const hoursHead = byMonth ? amount.hoursMonth : hourPage ? amount.hoursHour : amount.hoursYear;
  // The country's own table, then the pay at other hours a week.
  const halves = [
    us ? <UsTakeHome item={item} gross={pay.year} /> : null,
    figures.clt ? <CltTable item={item} month={figures.month} today={figures.clt} /> : null,
    locale === "fr" && item.period === "month" ? <FrNetTable item={item} /> : null,
    locale === "pt-BR" && item.period === "month" ? <BrNetSection item={item} /> : null,
    locale === "es" && item.period === "year" ? <EsNetSection item={item} /> : null,
    <Section title={amount.hoursTitle}>
      <Table
        head={[amount.hoursHead, hoursHead]}
        rows={WEEKLY_HOURS.map((hours) => [
          payNumber(hours, locale),
          byMonth ? money(payAt(hours).month, locale, false) : atHours(hours),
        ])}
      />
    </Section>,
  ].filter((half) => half !== null);

  return renderPayPage({
    locale,
    locales,
    path,
    route: AMOUNT_ROUTE,
    meta: { title: meta.title, description: meta.description, absoluteTitle: meta.absoluteTitle },
    assets,
    scripts: [assets.calc],
    parent: [SEO_PATHS.salaryCalculator, tools.salaryCalculator.name],
    title: meta.question,
    lead: meta.answer,
    main: (href) => {
      const nearby = (
        <Section title={amount.nearbyTitle}>
          {us ? (
            <UsLinks item={item} amount={amount} />
          ) : (
            <LinkList
              grid
              links={nearbyAmounts(item, 3, locale).map((other) => [
                other.slug,
                amountLabel(amount, other, locale),
              ])}
            />
          )}
          <LinkLine link={[href(SEO_PATHS.salaryCalculator), amount.back]} />
        </Section>
      );
      const even = halves.length % 2 === 0;
      return [
        <Calculator
          {...payForm({ t, locale, item, schedule, clt: figures.clt })}
          title={amount.calcTitle}
        />,
        <Beside>
          {halves}
          {even ? null : nearby}
        </Beside>,
        <Questions title={t.faqTitle} items={faq} />,
        even ? nearby : null,
      ];
    },
  });
}
