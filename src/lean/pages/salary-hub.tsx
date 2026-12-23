/** @jsxImportSource @/lean */
// The salary hub (/salary-to-hourly-calculator) as plain HTML: the calculator, its questions and links to all
// 270 amount pages, as the App Router page printed them, written to public/_l/p by scripts/site-build/lean-build.ts
// (docs/page-weight/REPORT.md 5, wave 2).
import { BRAND } from "@/config/brand";
import { SEO_PATHS } from "@/content/paths";
import en from "@/data/texts/en/salary-calculator.json";
import { amountLabel } from "@/features/salaries/lib/amount-copy";
import { monthlyAmountsFor, payAmountPath, payAmountsFor } from "@/features/salaries/lib/amounts";
import { LABOR_KINDS } from "@/features/salaries/lib/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/features/salaries/lib/br-labor-words";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/features/salaries/lib/br-net-words";
import { cltWeekOn } from "@/features/salaries/lib/clt";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import {
  IN_HAND_HUB_SLUG,
  IN_HAND_LINK,
  IN_LABOUR_META,
  IN_LINKS_TITLE,
} from "@/features/salaries/lib/in-copy";
import { IN_LABOUR_KINDS } from "@/features/salaries/lib/in-labour";
import { CLT_WORDS } from "@/features/salaries/lib/local-words";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
} from "@/features/salaries/lib/mx-labor-words";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/features/salaries/lib/mx-net-words";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { publishedLocales } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import { Fragment } from "../jsx-runtime";
import {
  Beside,
  Calculator,
  LinkList,
  payForm,
  Questions,
  renderPayPage,
  Section,
  type PageLink,
} from "./salary-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";

export const SALARY_HUB_PATH = SEO_PATHS.salaryCalculator;

type Faq = Messages["salaryCalculator"]["faq"];
// In the English file's order, so a translation can't reorder the questions.
const FAQ_ORDER = Object.keys(en.faq) as (keyof Faq)[];

// Each language's own calculators and guides, by slug.
const LOCAL: Partial<Record<Locale, { title: string; text?: string; links: PageLink[] }>> = {
  "pt-BR": {
    ...CLT_WORDS.hub,
    links: [
      [SALARY_WEEK_SLUG, CLT_WORDS.guide],
      [BR_NET_SLUG, BR_NET_WORDS.link],
      ...LABOR_KINDS.map((kind) => [BR_LABOR_SLUG[kind], BR_LABOR_WORDS[kind].link] as const),
    ],
  },
  en: {
    title: IN_LINKS_TITLE,
    links: [
      [IN_HAND_HUB_SLUG, IN_HAND_LINK],
      ...IN_LABOUR_KINDS.map((k) => [IN_LABOUR_META[k].slug, IN_LABOUR_META[k].link] as const),
    ],
  },
  es: {
    title: ES_NET_WORDS.amount.title,
    links: [
      [ES_NET_SLUG, ES_NET_WORDS.link],
      [MX_NET_SLUG, MX_NET_WORDS.link],
      [MX_FINIQUITO_SLUG, MX_FINIQUITO_WORDS.link],
      [MX_AGUINALDO_SLUG, MX_AGUINALDO_WORDS.link],
    ],
  },
};

export async function renderSalaryHub(locale: Locale, assets: LeanAssets): Promise<string> {
  const [t, locales] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    publishedLocales(SALARY_HUB_PATH),
  ]);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: localizedPath(locale, SALARY_HUB_PATH),
    description: t.intro,
  };
  const { common } = t;
  const local = LOCAL[locale];
  const byPeriod = (period: "hour" | "year") =>
    payAmountsFor(locale).filter((item) => item.period === period);
  const amounts = [
    [common.monthly, monthlyAmountsFor(locale)],
    [common.hourly, byPeriod("hour")],
    [common.yearly, byPeriod("year")],
  ] as const;

  return renderPayPage({
    locale,
    locales,
    path: SALARY_HUB_PATH,
    meta: t.meta,
    assets,
    scripts: [assets.calc],
    jsonLd: [freeToolJsonLd(app, appUrl(), locale)],
    column: true,
    title: (
      <Fragment>
        {t.title} <em class="display-em">{t.titleEm}</em>
      </Fragment>
    ),
    lead: t.intro,
    main: (href) => [
      // Brazil's calculator starts on the legal week of the day the page is built.
      <Calculator
        {...payForm({ t, locale, clt: locale === "pt-BR" ? cltWeekOn(new Date()) : null })}
      />,
      local ? (
        <Section title={local.title} intro={local.text}>
          <LinkList links={local.links.map(([slug, text]) => [href(payAmountPath(slug)), text])} />
        </Section>
      ) : null,
      <Questions title={t.faqTitle} items={FAQ_ORDER.map((key) => t.faq[key])} />,
      <Section title={common.title}>
        <Beside>
          {amounts.map(([title, items]) =>
            items.length ? (
              <div class="fq">
                <details>
                  <summary>{title}</summary>
                  <LinkList
                    grid
                    links={items.map((item) => [
                      href(payAmountPath(item.slug)),
                      amountLabel(t.amount, item, locale),
                    ])}
                  />
                </details>
              </div>
            ) : null,
          )}
        </Beside>
      </Section>,
    ],
  });
}

// Where scripts/site-build/lean-build.ts writes the hub, under public/: beside the folder of its amount pages.
export function salaryHubFile(locale: Locale): string {
  return `_l/p/${localeSegment(locale)}/salary.html`;
}
