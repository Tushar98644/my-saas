/** @jsxImportSource @/lean */
// What the pay pages share (src/lean/pages/salary-*.tsx): the page around a calculator, its steps, questions, links
// and sources, and the pay form of the hub and the amount pages (run by src/lean/client/calc.ts).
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

// The related pages and the laws or tables a calculator rests on.
export function Links({
  title,
  links,
  sourcesTitle,
  sources,
}: {
  title: string;
  links: readonly Source[];
  sourcesTitle: string;
  sources: readonly Source[];
}): Html {
  return (
    <section class="f n">
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li>
            <a href={link.href}>{link.text}</a>
          </li>
        ))}
      </ul>
      <h3>{sourcesTitle}</h3>
      <SourceList sources={sources} />
    </section>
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

const MXN = [0, 2].map(
  (digits) =>
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: "always",
    }),
);

// Pesos as Mexico's calculators print them, with centavos unless `cents` is false.
export const mxn = (value: number, cents = true) => MXN[cents ? 1 : 0]!.format(value);
