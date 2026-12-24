/** @jsxImportSource @/lean */
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site/tool-frame";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { keptLinks } from "@/content/kept";
import {
  HOURLY_ANSWER,
  LOCALE_CURRENCY,
  PAY_CURRENCIES,
  payNumber,
} from "@/features/salaries/lib/amount-copy";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { CLT_WEEKS, type CltWeek } from "@/features/salaries/lib/clt";
import {
  DEFAULT_SCHEDULE,
  PAY_PERIODS,
  SCHEDULE_LIMITS,
  type WorkSchedule,
} from "@/features/salaries/lib/convert";
import { payLocaleTag } from "@/features/salaries/lib/locale-tag";
import { CLT_WORDS, PAGAS_WORDS } from "@/features/salaries/lib/local-words";
import { decimalMarkOf, parseAmount } from "@/features/salaries/lib/parse-amount";
import { payAnswer } from "@/features/salaries/lib/pay-answer";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { sizeOf } from "../client/answer";
import { Document, shellWords } from "../shell";
import { currencySign } from "@/features/salaries/lib/currency-sign";
import { MoreTools, ToolClosing, ToolHead } from "../tool-parts";
import { FaqList } from "./guide-parts";

export function payPageFile(locale: Locale, slug: string): string {
  return `_l/p/${localeSegment(locale)}/salary/${slug}.html`;
}

export const AMOUNT_ROUTE = "/salary-to-hourly-calculator/[amount]";

export type PayHref = (path: string) => string;

const BEST_PAID = "pay=1&sort=pay";

export async function renderPayPage({
  locale,
  locales = [locale],
  path,
  route = path,
  meta,
  assets,
  scripts,
  jsonLd = [],
  tool = "salaryCalculator",
  parent,
  title,
  lead,
  updated,
  questions,
  main,
}: {
  locale: Locale;
  locales?: readonly Locale[];
  path: string;
  route?: string;
  meta: { title: string; description: string; absoluteTitle?: boolean };
  assets: LeanAssets;
  jsonLd?: readonly object[];
  tool?: "salaryCalculator" | "inHand";
  parent?: PageLink;
  title: Child;
  lead: string;
  updated?: string;
  scripts?: readonly string[];
  questions: QuestionList;
  main: (href: PayHref) => readonly (Html | null)[];
}): Promise<string> {
  const [t, words, published, frame, metadata] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
    toolFrame(locale, tool),
    withRootMetadata(locale, pageMetadata({ ...meta, path, locale, locales })),
  ]);
  const href = keptLinks(locale, published);
  const { closing } = t;
  const back = parent ? { href: href(parent[0]), label: parent[1] } : frame.back;
  const crumbs = [
    { name: frame.back.label, path: frame.back.href },
    ...(parent ? [{ name: back.label, path: back.href }] : []),
    { name: typeof title === "string" ? title : meta.title, path: localizedPath(locale, path) },
  ];
  const page = (
    <Fragment>
      <ToolHead
        back={back}
        art={frame.art}
        title={title}
        lead={lead}
        free={`${t.eyebrow}.`}
        facts={[scripts && t.tool.privacy, updated].filter(Boolean).join(" ")}
      />
      <div class="qc" data-paint={frame.paint}>
        {main(href)}
        <div class="qz">
          <Questions {...questions} />
          <ToolClosing
            otto={assets.otto.read}
            alt={closing.otto}
            title={closing.title}
            note={closing.note}
          >
            <a class="b g" href={`${href(ROUTES.home)}?${BEST_PAID}`} rel="nofollow">
              {closing.cta}
            </a>
          </ToolClosing>
        </div>
        <MoreTools frame={frame} />
      </div>
    </Fragment>
  );
  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      scripts,
      jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale), ...jsonLd],
    }),
    route: locale === "en" ? route : `/[lang]${route}`,
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, path) })),
    children: page,
  });
}

type Values = Record<string, string | number>;

export function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: Child;
  children?: Child;
}): Html {
  return (
    <section class="pc">
      <h2>{title}</h2>
      <div>
        {intro ? <p>{intro}</p> : null}
        {children}
      </div>
    </section>
  );
}

export function Beside({ children }: { children?: Child }): Html {
  return <div class="hv">{children}</div>;
}

export const Note = ({ children }: { children?: Child }) => <p class="nn">{children}</p>;

export function Steps({
  title,
  intro,
  items,
  values = {},
  plain = false,
  children,
}: {
  title: string;
  intro?: string;
  items: readonly string[];
  values?: Values;
  plain?: boolean;
  children?: Child;
}): Html {
  const lines = items.map((line) => <li>{fmt(line, values)}</li>);
  return (
    <Section title={title} intro={intro}>
      {plain ? <ul class="ns">{lines}</ul> : <ol class="ns">{lines}</ol>}
      {children}
    </Section>
  );
}

type QuestionList = {
  title: string;
  items: readonly { question: string; answer: string }[];
  values?: Values;
};

function Questions({ title, items, values = {} }: QuestionList): Html {
  return (
    <section class="qq">
      <h2>{title}</h2>
      <FaqList
        items={items.map(({ question, answer }) => ({
          question: fmt(question, values),
          answer: fmt(answer, values),
        }))}
      />
    </section>
  );
}

export type PageLink = readonly [href: string, text: string];

export function LinkList({
  links,
  grid = false,
}: {
  links: readonly PageLink[];
  grid?: boolean;
}): Html {
  return (
    <ul class={grid ? "la" : "ll"}>
      {links.map(([href, text]) => (
        <li>
          <a href={href}>{text}</a>
        </li>
      ))}
    </ul>
  );
}

export type Source = { href: string; text: string };

export function SourceList({ sources }: { sources: readonly Source[] }): Html {
  return (
    <ul class="ll">
      {sources.map((source) => (
        <li>
          <a href={source.href} rel="noopener">
            {source.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function LinkLine({ link: [href, text] }: { link: PageLink }): Html {
  return (
    <p>
      <a href={href}>{text}</a>
    </p>
  );
}

type TableProps = {
  head: Readonly<Record<string, string>> | readonly string[];
  rows: readonly (readonly Child[])[];
  text?: boolean;
  bars?: { column: number; sizes: readonly number[] };
};

export function Table({ head, rows, text = false, bars }: TableProps): Html {
  const names = Object.values(head);
  const most = Math.max(...(bars?.sizes ?? []));
  return (
    <table class={text ? "tv" : undefined}>
      <tr>
        {names.map((cell) => (
          <th>{cell}</th>
        ))}
      </tr>
      {rows.map((row, line) => (
        <tr>
          {row.map((cell, index) => (
            <td
              data-h={text && index ? names[index] : undefined}
              style={
                bars?.column === index
                  ? `--n:${((bars.sizes[line] ?? 0) / most).toFixed(3)}`
                  : undefined
              }
            >
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </table>
  );
}

export function WideTable({
  title,
  intro,
  ...table
}: TableProps & { title: string; intro?: string }): Html {
  return (
    <Section title={title} intro={intro}>
      <Table {...table} />
    </Section>
  );
}

type Half = { title: string; text: string; table?: TableProps; notes?: readonly string[] };

export function Halves({ halves }: { halves: readonly Half[] }): Html {
  return (
    <Beside>
      {halves.map(({ title, text, table, notes = [] }) => (
        <Section title={title} intro={text}>
          {table ? <Table {...table} /> : null}
          {notes.map((note) => (
            <Note>{note}</Note>
          ))}
        </Section>
      ))}
    </Beside>
  );
}

export type Pair = readonly [label: string, value: string, part?: number];

export function Pairs({ rows }: { rows: readonly Pair[] }): Html {
  return (
    <dl class="mo">
      {rows.map(([label, value, part]) => (
        <div>
          <dt data-c={part}>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type Part = { size: number; key?: string };

export function Split({ parts }: { parts: readonly Part[] }): Html {
  return (
    <p class="sb" aria-hidden="true">
      {parts.map(({ size, key }) => (
        <i data-b={key} style={`flex-grow:${size}`} hidden={!size}></i>
      ))}
    </p>
  );
}

export type Field = {
  name: string;
  label: string;
  type?: "money" | "int" | "date" | "select" | "check";
  value?: string;
  min?: number;
  max?: number;
  step?: "any";
  options?: readonly (readonly [value: string, text: string])[];
  placeholder?: string;
  hint?: string;
  after?: string;
  short?: boolean;
};

const MOST_STEPS = 400;

type FieldWords = Pick<Messages["salaryCalculator"]["tool"], "less" | "more">;

function Input({
  field,
  full,
  currency,
  words,
}: {
  field: Field;
  full: boolean;
  currency?: string;
  words: FieldWords;
}): Html {
  const {
    name,
    label,
    type = "money",
    value,
    min = 0,
    max = 99,
    step,
    options = [],
    hint,
    after,
  } = field;
  if (type === "check")
    return (
      <label class="a">
        <input name={name} type="checkbox" />
        {label}
      </label>
    );
  const line = `h-${name}`;
  const own = { id: `f-${name}`, name, "aria-describedby": line };
  const input = {
    money: () => (
      <input
        {...own}
        inputmode="decimal"
        autocomplete="off"
        maxlength="15"
        placeholder={field.placeholder}
        value={value}
      />
    ),
    int: () => (
      <input
        {...own}
        type="number"
        required={min > 0}
        inputmode={step ? "decimal" : "numeric"}
        min={min}
        max={max}
        step={step}
        value={value}
      />
    ),
    date: () => <input {...own} type="date" value={value} />,
    select: () => (
      <select {...own}>
        {options.map(([key, text]) => (
          <option value={key} selected={key === value}>
            {text}
          </option>
        ))}
      </select>
    ),
  }[type]();
  return (
    <div class={full ? "a" : type === "int" || field.short ? undefined : "o"}>
      <label for={own.id}>{label}</label>
      {type === "money" && currency ? (
        <span class="ix">
          <i aria-hidden="true">{currencySign(currency)}</i>
          {input}
        </span>
      ) : after ? (
        <span class="ix">
          {input}
          <i aria-hidden="true">{after}</i>
        </span>
      ) : type === "int" && max <= MOST_STEPS ? (
        <span class="ix iz">
          {input}
          <button type="button" tabindex="-1" data-by="-1" aria-label={words.less}></button>
          <button type="button" tabindex="-1" data-by="1" aria-label={words.more}></button>
        </span>
      ) : (
        input
      )}
      <p class="fh" id={line}>
        <span>{hint}</span>
        <b class="er" aria-live="polite"></b>
      </p>
    </div>
  );
}

export type FieldRule = Omit<Field, "label" | "hint" | "options"> & { options?: readonly string[] };

export function worded(
  fields: readonly FieldRule[],
  words: {
    fields: Record<string, string>;
    options?: Record<string, Record<string, string>>;
    hints?: Record<string, string>;
  },
): Field[] {
  return fields.map(({ options, ...field }) => ({
    ...field,
    label: words.fields[field.name] ?? field.name,
    hint: words.hints?.[field.name],
    options: options?.map((value) => [value, words.options?.[field.name]?.[value] ?? value]),
  }));
}

export type AnswerRow = {
  key: string;
  label: string;
  value: string | undefined;
  hidden?: boolean;
  template?: string;
};

export type CalculatorForm = {
  id: string;
  says: Record<string, string>;
  title: string;
  tool: Pick<Messages["salaryCalculator"]["tool"], "limits" | "whole" | "number"> & FieldWords;
  fields: readonly Field[];
  currency?: string;
  answerFirst?: boolean;
  under?: Html;
  answer: {
    title: string;
    example?: string;
    main: AnswerRow;
    rows: readonly AnswerRow[];
    parts?: readonly string[];
    note: string;
  };
};

export function AnswerPanel({
  title,
  example,
  children,
}: {
  title: string;
  example?: string;
  children?: Child;
}): Html {
  return (
    <section class="an" aria-labelledby="ra">
      <h2 id="ra">
        {title}
        {example ? <span>{example}</span> : null}
      </h2>
      <div>{children}</div>
    </section>
  );
}

export function Calculator({
  id,
  says,
  tool: { limits, whole, number, less, more },
  title,
  fields,
  currency,
  answerFirst = false,
  under,
  answer: { main, rows, note, parts = [], ...answer },
}: CalculatorForm): Html {
  const words = { ...says, limits, whole, number };
  const data = Object.entries(words).map(([key, text]) => [`data-${key}`, text]);
  const odd = fields.filter(({ type }) => type !== "check").length % 2 === 1;
  const values = new Map([main, ...rows].map(({ key, value }) => [key, value]));
  const form = (
    <div class="pc">
      <h2>{title}</h2>
      <div class="fs">
        {fields.map((field, index) => (
          <Input
            field={field}
            full={odd && index === 0}
            currency={currency}
            words={{ less, more }}
          />
        ))}
      </div>
    </div>
  );
  const result = (
    <AnswerPanel {...answer}>
      <output data-k={main.key}>{main.value}</output>
      {parts.length ? (
        <Split parts={parts.map((key) => ({ key, size: sizeOf(values.get(key)) }))} />
      ) : null}
      <dl class="mo">
        {rows.map((row) => (
          <div hidden={row.hidden}>
            <dt data-t={row.template} data-c={parts.indexOf(row.key) + 1 || undefined}>
              {row.label}
            </dt>
            <dd data-k={row.key}>{row.value}</dd>
          </div>
        ))}
      </dl>
      <Note>{note}</Note>
    </AnswerPanel>
  );
  return (
    <form class={answer.example ? "k xm" : "k"} id={id} novalidate {...Object.fromEntries(data)}>
      {answerFirst ? result : null}
      {under ? (
        <div class="pz">
          {form}
          {under}
        </div>
      ) : (
        form
      )}
      {answerFirst ? null : result}
    </form>
  );
}

export function payForm({
  t,
  locale,
  item,
  schedule = DEFAULT_SCHEDULE,
  clt,
}: {
  t: Messages["salaryCalculator"];
  locale: Locale;
  item?: PayAmount;
  schedule?: WorkSchedule;
  clt?: CltWeek | null;
}): CalculatorForm {
  const { tool, amount: words } = t;
  const tag = payLocaleTag(locale);
  const placeholder = item ? payNumber(item.amount, locale) : tool.amountPlaceholder;
  const from = item?.period ?? "year";
  const amount = item?.amount ?? parseAmount(placeholder, decimalMarkOf(tag));
  if (amount === null) throw new Error(`${locale}: ${placeholder} is not an amount`);
  const labels = {
    hour: words.labelHour,
    month: words.labelMonth,
    year: words.labelYear,
    ...(clt ? CLT_WORDS.calc.main : {}),
  };
  const asks = {
    hour: HOURLY_ANSWER[locale],
    year: item && locale !== "en" ? ("month" as const) : ("hour" as const),
  };
  const note = tool.result.note;
  const currency = LOCALE_CURRENCY[locale];
  const question = { amount, from, schedule, currency, tag, divisor: clt?.divisor };
  const answer = payAnswer(question, { labels, asks, note });
  const limit = (key: keyof WorkSchedule) => ({
    type: "int" as const,
    step: "any" as const,
    value: String(schedule[key]),
    ...SCHEDULE_LIMITS[key],
  });
  const row = (key: string, label: string): AnswerRow => ({
    key,
    label,
    value: answer.rows[key],
    hidden: key === answer.twin,
  });
  return {
    id: "pay",
    says: {
      e: tool.empty,
      n: note,
      h: labels.hour,
      m: labels.month,
      y: labels.year,
      q: `${asks.hour} ${asks.year}`,
    },
    tool,
    title: words.calcTitle,
    currency,
    answerFirst: item !== undefined,
    fields: [
      { name: "a", label: tool.amount, placeholder, value: item && placeholder },
      {
        name: "p",
        label: tool.period,
        type: "select",
        short: true,
        value: from,
        options: PAY_PERIODS.map((period) => [period, tool.periods[period]]),
      },
      {
        name: "c",
        label: tool.currency,
        type: "select",
        short: true,
        value: currency,
        options: PAY_CURRENCIES.map((code) => [code, code]),
      },
      ...(clt
        ? [
            {
              name: "j",
              label: CLT_WORDS.calc.label,
              hint: CLT_WORDS.calc.hint,
              type: "select" as const,
              value: String(clt.divisor),
              options: CLT_WEEKS.map(
                (week) => [String(week.divisor), CLT_WORDS.calc.options[week.hours]] as const,
              ),
            },
          ]
        : []),
      { name: "h", label: tool.hours, ...limit("hoursPerWeek") },
      { name: "d", label: tool.days, ...limit("daysPerWeek") },
      { name: "w", label: tool.weeks, hint: tool.weeksHint, ...limit("weeksPerYear") },
    ],
    answer: {
      title: item ? words.periodsTitle : tool.result.title,
      example: item ? undefined : tool.example,
      main: row("main", ""),
      rows: [
        ...(clt
          ? CLT_WORDS.calc.rows.split("|").map((template, index) => ({
              ...row(index ? "cltMonth" : "cltHour", fmt(template, { divisor: clt.divisor })),
              template,
            }))
          : []),
        ...PAY_PERIODS.flatMap((period) => [
          row(period, tool.result.rows[period]),
          ...(period === "month" && locale === "es" ? [row("month14", PAGAS_WORDS.row)] : []),
        ]),
      ],
      note: answer.note,
    },
  };
}

type CalculatorWords = {
  title: string;
  description: string;
  h1: string;
  lead: string;
  updated: string;
  exampleTitle: string;
  exampleIntro?: string;
  exampleSteps: readonly string[];
  faqTitle: string;
  faq: readonly { question: string; answer: string }[];
  linksTitle: string;
  sourcesTitle: string;
  sources: readonly Source[];
};

export async function renderCalculator({
  words: w,
  values,
  metaValues = values,
  form: { labels, main, rows, parts, note, ...form },
  sections,
  links,
  script,
  ...page
}: {
  locale: Locale;
  path: string;
  route?: string;
  assets: LeanAssets;
  jsonLd?: readonly object[];
  tool?: "salaryCalculator" | "inHand";
  script: string;
  words: CalculatorWords;
  values: Values;
  metaValues?: Values;
  form: Omit<CalculatorForm, "tool" | "answer"> & {
    labels: Record<string, string>;
    main: string;
    rows: Record<string, string>;
    parts?: readonly string[];
    note: string;
  };
  sections: (href: PayHref) => readonly Html[];
  links: readonly PageLink[];
}): Promise<string> {
  const answers = Object.entries(rows).map(([key, value]) => ({
    key,
    label: labels[key] ?? key,
    value,
  }));
  const answer = answers.find((row) => row.key === main);
  if (!answer) throw new Error(`calculator ${form.id}: no row ${main}`);
  const { tool } = await loadMessages(page.locale, "salaryCalculator");
  const example = (
    <Steps
      title={fmt(w.exampleTitle, values)}
      intro={w.exampleIntro ? fmt(w.exampleIntro, values) : undefined}
      items={w.exampleSteps}
      values={values}
    />
  );
  const isShort = form.fields.length === 1;
  return renderPayPage({
    ...page,
    meta: { title: w.title, description: fmt(w.description, metaValues), absoluteTitle: true },
    scripts: [script],
    title: w.h1,
    lead: fmt(w.lead, values),
    updated: fmt(w.updated, values),
    questions: { title: w.faqTitle, items: w.faq, values },
    main: (href) => [
      <Calculator
        {...form}
        tool={tool}
        under={isShort ? example : undefined}
        answer={{
          title: answer.label,
          main: answer,
          rows: answers.filter((row) => row !== answer),
          parts,
          note,
        }}
      />,
      isShort ? null : example,
      ...sections(href),
      <Beside>
        <Section title={w.linksTitle}>
          <LinkList links={links.map(([to, text]) => [href(to), text])} />
        </Section>
        <Section title={w.sourcesTitle}>
          <SourceList sources={w.sources} />
        </Section>
      </Beside>,
    ],
  });
}

export function each<K extends string>(
  format: (value: number) => string,
  amounts: Readonly<Record<K, number>>,
): Record<K, string> {
  const written = Object.entries<number>(amounts).map(([key, value]) => [key, format(value)]);
  return Object.fromEntries(written) as Record<K, string>;
}

export const percentIn = (tag: string, digits: number) => (rate: number) =>
  `${new Intl.NumberFormat(tag, { maximumFractionDigits: digits }).format(rate * 100)}%`;

export function bandNames(
  bands: readonly { upTo: number }[],
  words: { bandFirst: string; band: string; bandTop?: string },
  format: (value: number) => string,
  step = 0,
): string[] {
  return bands.map(({ upTo }, index) => {
    const last = bands[index - 1]?.upTo;
    if (last === undefined) return fmt(words.bandFirst, { to: format(upTo) });
    if (upTo === Infinity) return fmt(words.bandTop ?? "", { from: format(last) });
    return fmt(words.band, { from: format(last + step), to: format(upTo) });
  });
}

const pesos = (digits: number) => {
  const format = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: "always",
  });
  return (value: number) => format.format(value);
};

export const mxn = pesos(2);
export const mxnWhole = pesos(0);
