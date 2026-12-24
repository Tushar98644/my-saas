/** @jsxImportSource @/lean */
import { BRAND } from "@/config/brand";
import { SEO_PATHS } from "@/content/paths";
import en from "@/data/texts/en/salary-calculator.json";
import { amountLabel } from "@/features/salaries/lib/amount-copy";
import {
  monthlyAmountsFor,
  payAmountPath,
  payAmountsFor,
  type PayAmount,
} from "@/features/salaries/lib/amounts";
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
  renderPayPage,
  Section,
  type PageLink,
  type PayHref,
} from "./salary-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";

export const SALARY_HUB_PATH = SEO_PATHS.salaryCalculator;

type Faq = Messages["salaryCalculator"]["faq"];
const FAQ_ORDER = Object.keys(en.faq) as (keyof Faq)[];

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

const ROUND: Record<PayAmount["period"], readonly number[]> = {
  hour: [15, 20, 25, 30, 50],
  month: [2_000, 3_000, 5_000, 10_000],
  year: [40_000, 50_000, 60_000, 75_000, 100_000],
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
  const linksOf = (items: readonly PayAmount[], href: PayHref) =>
    items.map((item): PageLink => [
      href(payAmountPath(item.slug)),
      amountLabel(t.amount, item, locale),
    ]);
  const round = payAmountsFor(locale).filter(({ period, amount }) =>
    ROUND[period].includes(amount),
  );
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
    title: (
      <Fragment>
        {t.title} <em class="display-em">{t.titleEm}</em>
      </Fragment>
    ),
    lead: t.intro,
    questions: { title: t.faqTitle, items: FAQ_ORDER.map((key) => t.faq[key]) },
    main: (href) => [
      <Calculator
        {...payForm({ t, locale, clt: locale === "pt-BR" ? cltWeekOn(new Date()) : null })}
      />,
      <Beside>
        <Section title={common.title}>
          <LinkList grid links={linksOf(round, href)} />
          <div class="fq">
            {amounts.map(([title, items]) =>
              items.length ? (
                <details>
                  <summary>{title}</summary>
                  <LinkList grid links={linksOf(items, href)} />
                </details>
              ) : null,
            )}
          </div>
        </Section>
        {local ? (
          <Section title={local.title} intro={local.text}>
            <LinkList
              links={local.links.map(([slug, text]) => [href(payAmountPath(slug)), text])}
            />
          </Section>
        ) : null}
      </Beside>,
    ],
  });
}

export function salaryHubFile(locale: Locale): string {
  return `_l/p/${localeSegment(locale)}/salary.html`;
}
