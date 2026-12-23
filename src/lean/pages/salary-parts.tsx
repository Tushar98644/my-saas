/** @jsxImportSource @/lean */
// What the pay pages share (src/lean/pages/salary-*.tsx): the page in the tools' one layout (docs/design.md, Tool pages),
// its steps, questions, tables, links and sources, the calculator's sheet, the pay form of the hub and the amount pages,
// and a country's whole calculator page (renderCalculator).
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site/tool-frame";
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
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { MoreTools, ToolClosing, ToolHead } from "../tool-parts";
import { FaqColumns } from "./guide-parts";

// Where scripts/site-build/lean-build.ts writes a page, under public/: at its rewritten address.
export function payPageFile(locale: Locale, slug: string): string {
  return `_l/p/${localeSegment(locale)}/salary/${slug}.html`;
}

// The App Router route the amount pages replaced; the India pages report it to analytics too.
export const AMOUNT_ROUTE = "/salary-to-hourly-calculator/[amount]";

export type PayHref = (path: string) => string;

// A whole pay page: its title block, what `main` prints (it gets the links kept in this language), Otto's one line and
// three more tools. In one language unless `locales` names more; `route` is the App Router route it reports to
// analytics.
export async function renderPayPage({
  locale,
  locales = [locale],
  path,
  route = path,
  meta,
  assets,
  scripts,
  jsonLd,
  tool = "salaryCalculator",
  parent,
  column = false,
  title,
  lead,
  updated,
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
  // The calculator an amount's own page goes back to; a calculator goes back to Tools.
  parent?: PageLink;
  // The free tools' one centred column (.oc in site.css), as toolPage() draws the others.
  column?: boolean;
  title: Child;
  lead: string;
  // When its rules were last checked.
  updated?: string;
  // Its calculator's: a page with one says that the sums stay in the browser.
  scripts?: readonly string[];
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
  const page = (
    <Fragment>
      <ToolHead
        back={parent ? { href: href(parent[0]), label: parent[1] } : frame.back}
        art={frame.art}
        title={title}
        lead={lead}
        free={column ? `${t.eyebrow}.` : t.eyebrow}
        facts={[scripts && t.tool.privacy, updated].filter(Boolean).join(" ")}
      />
      <div class="qc">
        {main(href)}
        <ToolClosing
          otto={assets.otto.read}
          alt={closing.otto}
          title={closing.title}
          note={closing.note}
        >
          <a class="b g" href={ROUTES.dashboardJobs}>
            {closing.cta}
          </a>
        </ToolClosing>
        <MoreTools frame={frame} />
      </div>
    </Fragment>
  );
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts, jsonLd }),
    route: locale === "en" ? route : `/[lang]${route}`,
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, path) })),
    children: column ? <div class="oc">{page}</div> : page,
  });
}

type Values = Record<string, string | number>;

// A titled part of the page. Two of them in <Beside> stand side by side.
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
    <section>
      <h2>{title}</h2>
      {intro ? <p>{intro}</p> : null}
      {children}
    </section>
  );
}

// Parts in the same two halves as the tool above them.
export function Beside({ children }: { children?: Child }): Html {
  return <div class="hv">{children}</div>;
}

// Small print under a table.
export const Note = ({ children }: { children?: Child }) => <p class="nn">{children}</p>;

// Steps (numbered) or facts, their {placeholders} filled from `values`.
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

export function Questions({
  title,
  items,
  values = {},
}: {
  title: string;
  items: readonly { question: string; answer: string }[];
  values?: Values;
}): Html {
  return (
    <Section title={title}>
      <FaqColumns
        items={items.map(({ question, answer }) => ({
          question: fmt(question, values),
          answer: fmt(answer, values),
        }))}
      />
    </Section>
  );
}

export type PageLink = readonly [href: string, text: string];

// Links to nearby pages, on one line where they fit. `grid`: many short ones, in columns.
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

// A link on a line of its own.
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
  // Sentences instead of amounts: read from the left, and stacked on a phone, each under its column's name.
  text?: boolean;
};

export function Table({ head, rows, text = false }: TableProps): Html {
  const names = Object.values(head);
  return (
    <table class={text ? "tv" : undefined}>
      <tr>
        {names.map((cell) => (
          <th>{cell}</th>
        ))}
      </tr>
      {rows.map((row) => (
        <tr>
          {row.map((cell, index) => (
            <td data-h={text && index ? names[index] : undefined}>{cell}</td>
          ))}
        </tr>
      ))}
    </table>
  );
}

// A table the width of the page, under its title (and intro).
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

// Two subjects side by side, each with its table and the notes under it.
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

export type Pair = readonly [label: string, value: string];

// A list of labels and their amounts.
export function Pairs({ rows }: { rows: readonly Pair[] }): Html {
  return (
    <dl class="pl">
      {rows.map(([label, value]) => (
        <div>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// --- The calculators ---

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
  // Help under it; what is wrong with it takes the same place.
  hint?: string;
  // A short choice, two to a line on a phone too, as whole numbers are.
  short?: boolean;
};

// A field in three rows (its label, itself, its help), which line up with the ones beside it. `full`: on a line of its own.
function Input({ field, full }: { field: Field; full: boolean }): Html {
  const { name, label, type = "money", value, min = 0, max = 99, step, options = [], hint } = field;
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
    // As long as the largest pay anyone types, so an answer never runs out of its sheet.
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
      {input}
      <p class="fh" id={line}>
        <span>{hint}</span>
        <b class="er" aria-live="polite"></b>
      </p>
    </div>
  );
}

// Fields as a country's rules list them, with their words: each one's label, its choices' and its help.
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
  // The label's own template, when the script rewrites it.
  template?: string;
};

export type CalculatorForm = {
  id: string;
  // The sentences its script says, as data-* attributes: data-e, what is missing, and the page's own. The ones every
  // calculator has are `tool`'s: its limits, a whole number, a number over 0.
  says: Record<string, string>;
  title?: string;
  // The form's name for a reader, when it has no title.
  name?: string;
  tool: Pick<Messages["salaryCalculator"]["tool"], "limits" | "whole" | "number">;
  fields: readonly Field[];
  // Three short ones to a line, not two.
  thirds?: boolean;
  answer: {
    title: string;
    // "Example", on an answer that isn't the visitor's own yet.
    example?: string;
    // The one thing it comes down to.
    main: AnswerRow;
    rows: readonly AnswerRow[];
    note: string;
  };
};

// A pay tool: one white sheet, the form on the left and its answer on the right (the lean pages' own Workbench,
// features/tools/components/shared/workbench.tsx), with the answer already in it. src/lean/client/answer.ts runs it.
export function Calculator({
  id,
  says,
  tool: { limits, whole, number },
  title,
  name,
  fields,
  thirds = false,
  answer: { example, main, rows, note, ...answer },
}: CalculatorForm): Html {
  const words = { ...says, limits, whole, number };
  const data = Object.entries(words).map(([key, text]) => [`data-${key}`, text]);
  // Two to a line, so with an odd one the first has the whole line; of three to a line, the long choice has it.
  const odd = fields.filter(({ type }) => type !== "check").length % 2 === 1;
  const isFull = ({ type, short }: Field, index: number) =>
    thirds ? type === "select" && !short : odd && index === 0;
  return (
    <form
      class={example ? "k xm" : "k"}
      id={id}
      aria-label={name}
      novalidate
      {...Object.fromEntries(data)}
    >
      <div>
        {title ? <h2>{title}</h2> : null}
        <div class={thirds ? "fs t" : "fs"}>
          {fields.map((field, index) => (
            <Input field={field} full={isFull(field, index)} />
          ))}
        </div>
      </div>
      <section aria-labelledby="ra">
        <h2 id="ra">
          {answer.title}
          {example ? <span>{example}</span> : null}
        </h2>
        <output data-k={main.key}>{main.value}</output>
        <dl class="pl">
          {rows.map((row) => (
            <div hidden={row.hidden}>
              <dt data-t={row.template}>{row.label}</dt>
              <dd data-k={row.key}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <Note>{note}</Note>
      </section>
    </form>
  );
}

// The pay calculator of the hub and the amount pages, answered for `item`, or on the hub for the example its empty box
// shows, with the same code its script runs (src/lean/client/calc.ts). Brazil's answers by the CLT, on the week picked in it.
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
  // A year's pay is answered as the page asks it: by the month outside English, but by the hour on the hub.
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
    thirds: true,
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

// A country's calculator page: its form with the example already worked out, the example in steps, the country's own
// tables, then questions, links and sources. The words' {placeholders} are filled from `values`.
export async function renderCalculator({
  words: w,
  values,
  metaValues = values,
  form: { labels, main, rows, note, ...form },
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
  // Where the description writes an amount another way than the page.
  metaValues?: Values;
  form: Omit<CalculatorForm, "title" | "tool" | "answer"> & {
    labels: Record<string, string>;
    // The row the answer comes down to, which names it.
    main: string;
    // The example's result, by row.
    rows: Record<string, string>;
    note: string;
  };
  sections: (href: PayHref) => readonly Html[];
  // The related pages, by path.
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
  return renderPayPage({
    ...page,
    meta: { title: w.title, description: fmt(w.description, metaValues), absoluteTitle: true },
    scripts: [script],
    title: w.h1,
    lead: fmt(w.lead, values),
    updated: fmt(w.updated, values),
    main: (href) => [
      <Calculator
        {...form}
        tool={tool}
        answer={{
          title: answer.label,
          main: answer,
          rows: answers.filter((row) => row !== answer),
          note,
        }}
      />,
      <Steps
        title={fmt(w.exampleTitle, values)}
        intro={w.exampleIntro ? fmt(w.exampleIntro, values) : undefined}
        items={w.exampleSteps}
        values={values}
      />,
      ...sections(href),
      <Questions title={w.faqTitle} items={w.faq} values={values} />,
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

// --- Figures ---

// Amounts by name, each written by `format`.
export function each<K extends string>(
  format: (value: number) => string,
  amounts: Readonly<Record<K, number>>,
): Record<K, string> {
  const written = Object.entries<number>(amounts).map(([key, value]) => [key, format(value)]);
  return Object.fromEntries(written) as Record<K, string>;
}

export const percentIn = (tag: string, digits: number) => (rate: number) =>
  `${new Intl.NumberFormat(tag, { maximumFractionDigits: digits }).format(rate * 100)}%`;

// Each band of a tax table in words: the first up to an amount, the last over one, the others between two.
export function bandNames(
  bands: readonly { upTo: number }[],
  words: { bandFirst: string; band: string; bandTop?: string },
  format: (value: number) => string,
  // What the next band starts above the last one's end.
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

// Pesos as Mexico's calculators print them, with centavos and without.
export const mxn = pesos(2);
export const mxnWhole = pesos(0);
