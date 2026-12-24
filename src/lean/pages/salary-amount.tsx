/** @jsxImportSource @/lean */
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
  renderPayPage,
  Section,
  Split,
  Table,
  type Pair,
  type Part,
} from "./salary-parts";
import { PaySourceLine } from "./salary-source";
import { UsLinks, UsTakeHome, usTaxAnswer } from "./salary-us";
import { SALARY_WEEK_SLUG, weekCell } from "./salary-week";

function CltTable({ item, month, today }: { item: PayAmount; month: number; today: CltWeek }) {
  const hourPage = item.period === "hour";
  const w = CLT_WORDS;
  const payOn = ({ divisor }: CltWeek) =>
    hourPage ? cltMonth(item.amount, divisor) : cltHour(month, divisor);
  const cells = (pay: number) =>
    hourPage
      ? [money(pay, "pt-BR", false)]
      : [money(pay, "pt-BR", true), money(pay * 1.5, "pt-BR", true)];
  return (
    <Section title={w.title} intro={hourPage ? w.introHour : w.intro}>
      <Table
        head={[w.week, w.divisor, ...(hourPage ? [w.month] : [w.hour, w.overtime])]}
        rows={CLT_WEEKS.map((week) => [
          weekCell(week, today),
          String(week.divisor),
          ...cells(payOn(week)),
        ])}
        bars={hourPage ? { column: 2, sizes: CLT_WEEKS.map(payOn) } : undefined}
      />
      <LinkLine link={[SALARY_WEEK_SLUG, w.guide]} />
      {item.period === "month" ? null : <PaySourceLine locale="pt-BR" item={item} />}
    </Section>
  );
}

function NetSection({
  words,
  slug,
  rows,
  parts,
  children,
}: {
  words: { title: string; intro: string; calc: string };
  slug: string;
  rows: readonly Pair[];
  parts: readonly Part[];
  children?: Child;
}) {
  return (
    <Section title={words.title} intro={words.intro}>
      <Split parts={parts} />
      <Pairs rows={rows} />
      <LinkLine link={[slug, words.calc]} />
      {children}
    </Section>
  );
}

function BrNetSection({ item }: { item: PayAmount }) {
  const gross = item.amount;
  const { inss, irrf, net } = brNet2026({ gross });
  const { amount, rows } = BR_NET_WORDS;
  const pay = each((value) => money(value, "pt-BR", true), { gross, inss, irrf: irrf.tax, net });
  const shown = [["gross"], ["inss", 2], ["irrf", 3], ["net", 1]] as const;
  return (
    <NetSection
      words={amount}
      slug={BR_NET_SLUG}
      rows={shown.map(([key, part]) => [rows[key], pay[key], part])}
      parts={[{ size: net }, { size: inss }, { size: irrf.tax }]}
    >
      <PaySourceLine locale="pt-BR" item={item} />
    </NetSection>
  );
}

function EsNetSection({ item }: { item: PayAmount }) {
  const { ss, irpf, net, month14 } = esNet2026({ gross: item.amount });
  const { amount, rows } = ES_NET_WORDS;
  const pay = each((value) => money(value, "es", true), { ss, irpf: irpf.tax, net, month14 });
  const shown = [["ss", 2], ["irpf", 3], ["net", 1], ["month14"]] as const;
  return (
    <NetSection
      words={amount}
      slug={ES_NET_SLUG}
      rows={shown.map(([key, part]) => [rows[key], pay[key], part])}
      parts={[{ size: net }, { size: ss }, { size: irpf.tax }]}
    >
      <PaySourceLine locale="es" item={item} />
    </NetSection>
  );
}

export async function renderSalaryAmount(
  locale: Locale,
  item: PayAmount,
  assets: LeanAssets,
): Promise<string> {
  // Brazil's legal week changes on set days: the page is for the day it is built.
  const on = new Date();
  const path = payAmountPath(item.slug);
  const [t, { tools }] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    loadMessages(locale, "freeTools"),
  ]);
  const locales = item.period === "month" ? [locale] : await publishedLocales(path);
  const amount = t.amount;
  const meta = amountMeta(amount, item, locale, on);
  const schedule = scheduleFor(locale);
  const figures = amountFigures(item, locale, on);
  const pay = figures.pay;
  const hourPage = item.period === "hour";
  const us = locale === "en";
  const payAt = (hours: number) =>
    payIn(item.amount, item.period, { ...schedule, hoursPerWeek: hours });
  const askedAt = (hours: number) => payAt(hours)[hourPage ? "year" : "hour"];
  const atHours = (hours: number) => money(askedAt(hours), locale, !hourPage);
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
        bars={{ column: 1, sizes: WEEKLY_HOURS.map(askedAt) }}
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
    questions: { title: t.faqTitle, items: faq },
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
        <Calculator {...payForm({ t, locale, item, schedule, clt: figures.clt })} />,
        <Beside>
          {halves}
          {even ? null : nearby}
        </Beside>,
        even ? nearby : null,
      ];
    },
  });
}
