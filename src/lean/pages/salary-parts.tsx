/** @jsxImportSource @/lean */
// What the pay pages share (src/lean/pages/salary-*.tsx): the page, its steps, questions, tables, links and sources, a
// country's whole calculator page (renderCalculator), and the pay form of the hub and the amount pages (run by
// src/lean/client/calc.ts).
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { keptLinks } from "@/content/kept";
import { LOCALE_CURRENCY, PAY_CURRENCIES, payNumber } from "@/features/salaries/lib/amount-copy";
import type { PayAmount } from "@/features/salaries/lib/amounts";
import { CLT_WEEKS, type CltWeek } from "@/features/salaries/lib/clt";
import { DEFAULT_SCHEDULE, PAY_PERIODS } from "@/features/salaries/lib/convert";
import { CLT_WORDS } from "@/features/salaries/lib/local-words";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";

// Where scripts/site-build/lean-build.ts writes a page, under public/: at its rewritten address.
export function payPageFile(locale: Locale, slug: string): string {
  return `_l/p/${localeSegment(locale)}/salary/${slug}.html`;
}

// The App Router route the amount pages replaced; the India pages report it to analytics too.
export const AMOUNT_ROUTE = "/salary-to-hourly-calculator/[amount]";

export type PayHref = (path: string) => string;

// A whole pay page: what `main` prints (it gets the links kept in this language), then the closing panel, then
// `after`. In one language unless `locales` names more; `route` is the App Router route it reports to analytics.
export async function renderPayPage({
  locale,
  locales = [locale],
  path,
  route = path,
  meta,
  assets,
  scripts,
  jsonLd,
  main,
  after,
}: {
  locale: Locale;
  locales?: readonly Locale[];
  path: string;
  route?: string;
  meta: { title: string; description: string; absoluteTitle?: boolean };
  assets: LeanAssets;
  scripts?: readonly string[];
  jsonLd?: readonly object[];
  main: (href: PayHref) => Html;
  after?: Html;
}): Promise<string> {
  const [{ closing }, words, published, metadata] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedPages(locale),
    withRootMetadata(locale, pageMetadata({ ...meta, path, locale, locales })),
  ]);
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts, jsonLd }),
    route: locale === "en" ? route : `/[lang]${route}`,
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, path) })),
    children: (
      <Fragment>
        {main(keptLinks(locale, published))}
        <section class="cs">
          <div>
            <img
              src={assets.otto.read ?? ""}
              alt={closing.otto}
              width="144"
              height="144"
              loading="lazy"
            />
            <h2>{closing.title}</h2>
            <a class="b g" href={ROUTES.dashboardJobs}>
              {closing.cta}
            </a>
            <p>{closing.note}</p>
          </div>
        </section>
        {after}
      </Fragment>
    ),
  });
}

type Values = Record<string, string | number>;

// A page's first lines: `lead`'s class, when it has one, sets it larger.
export function PayHead({
  eyebrow,
  title,
  lead,
  leadClass,
  basis,
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  leadClass?: string;
  basis: string;
  children?: Child;
}): Html {
  return (
    <header class="h">
      <p>{eyebrow}</p>
      <h1>{title}</h1>
      <p class={leadClass}>{lead}</p>
      <p>{basis}</p>
      {children}
    </header>
  );
}

// The page's parts, each with a rule under it; a part this page doesn't have is left out.
export function Ruled({ parts }: { parts: readonly (Html | null)[] }): Html {
  return (
    <Fragment>
      {parts.map((part) =>
        part === null ? null : (
          <Fragment>
            {part}
            <hr />
          </Fragment>
        ),
      )}
    </Fragment>
  );
}

// A numbered list (or a plain one), its {placeholders} filled from `values`.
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
    <section class="f gd">
      <h2>{title}</h2>
      {intro ? <p>{intro}</p> : null}
      {plain ? <ul>{lines}</ul> : <ol>{lines}</ol>}
      {children}
    </section>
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
    <section class="f q">
      <h2>{title}</h2>
      <div>
        {items.map((item) => (
          <details>
            <summary>{fmt(item.question, values)}</summary>
            <p>{fmt(item.answer, values)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

type Source = { href: string; text: string };

export function SourceList({ sources }: { sources: readonly Source[] }): Html {
  return (
    <ul>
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

export type PageLink = readonly [href: string, text: string];

export function LinkList({ links }: { links: readonly PageLink[] }): Html {
  return (
    <ul>
      {links.map(([href, text]) => (
        <li>
          <a href={href}>{text}</a>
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

// The pay form's fields: the amount (an amount page's own, filled in), its period and currency, Brazil's choice of
// CLT week (src/features/salaries/lib/clt.ts) and the working hours.
export function PayFields({
  tool,
  locale,
  item,
  hoursPerWeek = DEFAULT_SCHEDULE.hoursPerWeek,
  clt,
}: {
  tool: Messages["salaryCalculator"]["tool"];
  locale: Locale;
  item?: PayAmount;
  hoursPerWeek?: number;
  clt?: CltWeek | null;
}): Html {
  return (
    <Fragment>
      <div class="g3">
        <label>
          {tool.amount}
          <input
            name="a"
            placeholder={tool.amountPlaceholder}
            value={item ? payNumber(item.amount, locale) : undefined}
          />
        </label>
        <label>
          {tool.period}
          <select name="p">
            {PAY_PERIODS.map((period) => (
              <option selected={period === (item?.period ?? "year")}>{tool.periods[period]}</option>
            ))}
          </select>
        </label>
        <label>
          {tool.currency}
          <select name="c">
            {PAY_CURRENCIES.map((code) => (
              <option selected={code === LOCALE_CURRENCY[locale]}>{code}</option>
            ))}
          </select>
        </label>
      </div>
      {clt ? (
        <label>
          {CLT_WORDS.calc.label}
          <select name="j">
            {CLT_WEEKS.map((week) => (
              <option value={String(week.divisor)} selected={week === clt}>
                {CLT_WORDS.calc.options[week.hours]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div class="g3">
        <label>
          {tool.hours}
          <input name="h" value={hoursPerWeek} />
        </label>
        <label>
          {tool.days}
          <input name="d" value={DEFAULT_SCHEDULE.daysPerWeek} />
        </label>
        <div>
          <label>
            {tool.weeks}
            <input name="w" value={DEFAULT_SCHEDULE.weeksPerYear} aria-describedby="wh" />
          </label>
          <p id="wh">{tool.weeksHint}</p>
        </div>
      </div>
    </Fragment>
  );
}

type Column = readonly Child[];
type TableProps = {
  head: Readonly<Record<string, string>> | readonly string[];
  rows: readonly Column[];
};

export function Table({ head, rows }: TableProps): Html {
  return (
    <table>
      <tr>
        {Object.values(head).map((cell) => (
          <th>{cell}</th>
        ))}
      </tr>
      {rows.map((row) => (
        <tr>
          {row.map((cell) => (
            <td>{cell}</td>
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
  bare = false,
  ...table
}: TableProps & { title: string; intro?: string; bare?: boolean }): Html {
  const words = (
    <Fragment>
      <h2>{title}</h2>
      {intro ? <p>{intro}</p> : null}
    </Fragment>
  );
  return (
    <section class="f g1 gw">
      {bare ? words : <div>{words}</div>}
      <Table {...table} />
    </section>
  );
}

type Half = { title: string; text: string; table?: TableProps; notes?: readonly string[] };

// Two subjects side by side, each with its table and the notes under it.
export function Halves({ halves }: { halves: readonly Half[] }): Html {
  return (
    <section class="f g1">
      {halves.map(({ title, text, table, notes = [] }) => (
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
          {table ? <Table {...table} /> : null}
          {notes.map((note) => (
            <p>{note}</p>
          ))}
        </div>
      ))}
    </section>
  );
}

export type Pair = readonly [label: string, value: string];

// A list of labels and their amounts.
export function Pairs({ rows }: { rows: readonly Pair[] }): Html {
  return (
    <dl class="pl">
      {rows.map(([label, value]) => (
        <Fragment>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

// The card a form stands in.
export function Card({ children }: { children?: Child }): Html {
  return (
    <div class="k">
      <div>{children}</div>
    </div>
  );
}

export function Result({ title, children }: { title: string; children?: Child }): Html {
  return (
    <section aria-live="polite">
      <h2>{title}</h2>
      <output>{children}</output>
    </section>
  );
}

export type Field = {
  name: string;
  label: string;
  type?: "money" | "int" | "date" | "select" | "check";
  value?: string;
  min?: number;
  max?: number;
  options?: readonly (readonly [value: string, text: string])[];
  placeholder?: string;
  // The id of the hint that explains it.
  hint?: string;
};

function Input({ field }: { field: Field }): Html {
  const { name, label, type = "money", value, min = 0, max = 99, options = [] } = field;
  const input = {
    money: () => (
      <input
        name={name}
        inputmode="decimal"
        autocomplete="off"
        placeholder={field.placeholder}
        value={value}
        aria-describedby={field.hint}
      />
    ),
    int: () => (
      <input name={name} type="number" inputmode="numeric" min={min} max={max} value={value} />
    ),
    date: () => <input name={name} type="date" value={value} />,
    select: () => (
      <select name={name}>
        {options.map(([key, text]) => (
          <option value={key} selected={key === value}>
            {text}
          </option>
        ))}
      </select>
    ),
    check: () => <input name={name} type="checkbox" />,
  }[type]();
  return (
    <label>
      {type === "check" ? null : label}
      {input}
      {type === "check" ? label : null}
    </label>
  );
}

// Fields as a country's rules list them, with their words: each one's label, and its choices'.
export type FieldRule = Omit<Field, "label" | "options"> & { options?: readonly string[] };

export function worded(
  fields: readonly FieldRule[],
  words: { fields: Record<string, string>; options?: Record<string, Record<string, string>> },
): Field[] {
  return fields.map(({ options, ...field }) => ({
    ...field,
    label: words.fields[field.name] ?? field.name,
    options: options?.map((value) => [value, words.options?.[field.name]?.[value] ?? value]),
  }));
}

type CalculatorWords = {
  title: string;
  description: string;
  eyebrow: string;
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
export function renderCalculator({
  words: w,
  values,
  metaValues = values,
  leadClass,
  form,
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
  script: string;
  words: CalculatorWords;
  values: Values;
  // Where the description writes an amount another way than the page.
  metaValues?: Values;
  leadClass?: string;
  form: {
    id: string;
    // The sentences its script says, as data-* attributes.
    says: Record<string, string>;
    title?: string;
    fields: readonly Field[];
    hint?: string;
    result: string;
    labels: Record<string, string>;
    // The example's result, by row.
    rows: Record<string, string>;
    note: string;
  };
  sections: (href: PayHref) => readonly Html[];
  // The related pages, by path.
  links: readonly PageLink[];
}): Promise<string> {
  const says = Object.entries(form.says).map(([key, text]) => [`data-${key}`, text]);
  const inputs = form.fields.map((field) => <Input field={field} />);
  const rows = Array.from({ length: Math.ceil(inputs.length / 3) }, (_, i) => (
    <div class="g3">{inputs.slice(i * 3, i * 3 + 3)}</div>
  ));
  return renderPayPage({
    ...page,
    meta: { title: w.title, description: fmt(w.description, metaValues), absoluteTitle: true },
    scripts: [script],
    main: (href) => (
      <Fragment>
        <PayHead
          eyebrow={w.eyebrow}
          title={w.h1}
          lead={fmt(w.lead, values)}
          leadClass={leadClass}
          basis={fmt(w.updated, values)}
        />
        <div class="w">
          <Card>
            <form id={form.id} {...Object.fromEntries(says)}>
              {form.title ? <h2>{form.title}</h2> : null}
              {inputs.length === 1 ? inputs : rows}
              {form.hint ? <p id="wh">{form.hint}</p> : null}
              <Result title={form.result}>
                <dl>
                  {Object.entries(form.rows).map(([row, value]) => (
                    <div>
                      <dt>{form.labels[row]}</dt>
                      <dd data-k={row}>{value}</dd>
                    </div>
                  ))}
                </dl>
                <p>{form.note}</p>
              </Result>
            </form>
          </Card>
          <hr />
          <Ruled
            parts={[
              <Steps
                title={fmt(w.exampleTitle, values)}
                intro={w.exampleIntro ? fmt(w.exampleIntro, values) : undefined}
                items={w.exampleSteps}
                values={values}
              />,
              ...sections(href),
              <Questions title={w.faqTitle} items={w.faq} values={values} />,
              <section class="f n">
                <h2>{w.linksTitle}</h2>
                <LinkList links={links.map(([to, text]) => [href(to), text])} />
                <h3>{w.sourcesTitle}</h3>
                <SourceList sources={w.sources} />
              </section>,
            ]}
          />
        </div>
      </Fragment>
    ),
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
