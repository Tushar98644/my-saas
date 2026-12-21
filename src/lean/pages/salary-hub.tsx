/** @jsxImportSource @/lean */
// The salary hub (/salary-to-hourly-calculator) as plain HTML: the calculator, its questions and links to all
// 270 amount pages, as the App Router page printed them, written to public/_l/p by scripts/site-build/lean-build.ts
// (docs/page-weight/REPORT.md 5, wave 2).
import { toolFrame } from "@/components/site/tool-frame";
import { BRAND } from "@/config/brand";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/i18n/messages/en/salary-calculator";
import { localizedPath } from "@/i18n/pages";
import { publishedLocales } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import { amountLabel } from "@/features/salaries/lib/amount-copy";
import { monthlyAmountsFor, payAmountPath, payAmountsFor } from "@/features/salaries/lib/amounts";
import { cltWeekOn } from "@/features/salaries/lib/clt";
import { PAY_PERIODS } from "@/features/salaries/lib/convert";
import { CLT_WORDS, PAGAS_WORDS } from "@/features/salaries/lib/local-words";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { PayFields, type PayHref, Questions, renderPayPage } from "./salary-parts";
import { Fragment } from "../jsx-runtime";
import { MoreTools, ToolArt, ToolBack } from "../tool-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";
import { BR_NET_SLUG, BR_NET_WORDS } from "@/features/salaries/lib/br-net-words";
import { LABOR_KINDS } from "@/features/salaries/lib/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/features/salaries/lib/br-labor-words";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/features/salaries/lib/es-net-words";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
} from "@/features/salaries/lib/mx-labor-words";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/features/salaries/lib/mx-net-words";
import {
  IN_HAND_HUB_PATH,
  IN_HAND_LINK,
  IN_LABOUR_META,
  IN_LINKS_TITLE,
  inLabourPath,
} from "@/features/salaries/lib/in-copy";
import { IN_LABOUR_KINDS } from "@/features/salaries/lib/in-labour";

export const SALARY_HUB_PATH = SEO_PATHS.salaryCalculator;

type Faq = Messages["salaryCalculator"]["faq"];
// In the English file's order, so a translation can't reorder the questions.
const FAQ_ORDER = Object.keys(en.faq) as (keyof Faq)[];

export async function renderSalaryHub(
  locale: Locale,
  assets: LeanAssets,
  // The day the page is built for: Brazil's calculator starts on that day's legal week.
  on: Date = new Date(),
): Promise<string> {
  const [t, locales, frame] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    publishedLocales(SALARY_HUB_PATH),
    toolFrame(locale, "salaryCalculator"),
  ]);
  const app = freeToolJsonLd(
    {
      name: fmt(t.toolName, { brand: BRAND.name }),
      path: localizedPath(locale, SALARY_HUB_PATH),
      description: t.intro,
    },
    appUrl(),
    locale,
  );
  const tool = t.tool;
  const brazil = locale === "pt-BR";
  const monthly = monthlyAmountsFor(locale);

  const main = (href: PayHref) => (
    <Fragment>
      <header class="h">
        <ToolBack back={frame.back} />
        <p>{t.eyebrow}</p>
        <h1>
          {t.title} <em class="display-em">{t.titleEm}</em>
        </h1>
        <p class="l">{t.intro}</p>
        <ToolArt art={frame.art} />
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form
              class="z"
              data-l={PAY_PERIODS.map((period) => tool.result.rows[period]).join("|")}
              data-i={tool.invalid}
              data-n={tool.result.note}
              data-c={brazil ? CLT_WORDS.calc.rows : undefined}
              data-p={locale === "es" ? PAGAS_WORDS.row : undefined}
            >
              <PayFields tool={tool} locale={locale} clt={brazil ? cltWeekOn(on) : null} />
              <section aria-live="polite">
                <h2>{tool.result.title}</h2>
                <output>
                  <p class="e">{tool.empty}</p>
                </output>
              </section>
            </form>
          </div>
        </div>
        <hr />
        <Questions title={t.faqTitle} items={FAQ_ORDER.map((key) => t.faq[key])} />
        <hr />
        {brazil ? (
          <Fragment>
            <section class="f n">
              <h2>{CLT_WORDS.hub.title}</h2>
              <p>{CLT_WORDS.hub.text}</p>
              <p>
                <a href={href(payAmountPath(SALARY_WEEK_SLUG))}>{CLT_WORDS.guide}</a>
              </p>
              <p>
                <a href={href(payAmountPath(BR_NET_SLUG))}>{BR_NET_WORDS.link}</a>
              </p>
              {LABOR_KINDS.map((kind) => (
                <p>
                  <a href={href(payAmountPath(BR_LABOR_SLUG[kind]))}>{BR_LABOR_WORDS[kind].link}</a>
                </p>
              ))}
            </section>
            <hr />
          </Fragment>
        ) : null}
        {locale === "en" ? (
          <Fragment>
            <section class="f n">
              <h2>{IN_LINKS_TITLE}</h2>
              <p>
                <a href={IN_HAND_HUB_PATH}>{IN_HAND_LINK}</a>
              </p>
              {IN_LABOUR_KINDS.map((kind) => (
                <p>
                  <a href={inLabourPath(kind)}>{IN_LABOUR_META[kind].link}</a>
                </p>
              ))}
            </section>
            <hr />
          </Fragment>
        ) : null}
        {locale === "es" ? (
          <Fragment>
            <section class="f n">
              <h2>{ES_NET_WORDS.amount.title}</h2>
              <p>
                <a href={href(payAmountPath(ES_NET_SLUG))}>{ES_NET_WORDS.link}</a>
              </p>
              <p>
                <a href={href(payAmountPath(MX_NET_SLUG))}>{MX_NET_WORDS.link}</a>
              </p>
              <p>
                <a href={href(payAmountPath(MX_FINIQUITO_SLUG))}>{MX_FINIQUITO_WORDS.link}</a>
              </p>
              <p>
                <a href={href(payAmountPath(MX_AGUINALDO_SLUG))}>{MX_AGUINALDO_WORDS.link}</a>
              </p>
            </section>
            <hr />
          </Fragment>
        ) : null}
        <section class="f c">
          <h2>{t.common.title}</h2>
          {monthly.length ? (
            <Fragment>
              <h3>{t.common.monthly}</h3>
              <ul>
                {monthly.map((item) => (
                  <li>
                    <a href={href(payAmountPath(item.slug))}>
                      {amountLabel(t.amount, item, locale)}
                    </a>
                  </li>
                ))}
              </ul>
            </Fragment>
          ) : null}
          {(["hour", "year"] as const).map((period) => (
            <Fragment>
              <h3>{period === "hour" ? t.common.hourly : t.common.yearly}</h3>
              <ul>
                {payAmountsFor(locale)
                  .filter((item) => item.period === period)
                  .map((item) => (
                    <li>
                      <a href={href(payAmountPath(item.slug))}>
                        {amountLabel(t.amount, item, locale)}
                      </a>
                    </li>
                  ))}
              </ul>
            </Fragment>
          ))}
        </section>
        <hr />
      </div>
    </Fragment>
  );

  return renderPayPage({
    locale,
    locales,
    path: SALARY_HUB_PATH,
    meta: t.meta,
    assets,
    scripts: [assets.calc],
    jsonLd: [app],
    main,
    after: <MoreTools frame={frame} />,
  });
}

// Where scripts/site-build/lean-build.ts writes the hub, under public/: beside the folder of its amount pages.
export function salaryHubFile(locale: Locale): string {
  return `_l/p/${localeSegment(locale)}/salary.html`;
}
