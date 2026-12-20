/** @jsxImportSource @/lean */
// The salary hub (/salary-to-hourly-calculator) as plain HTML: the calculator, its questions and links to all
// 270 amount pages, as the App Router page printed them, written to public/_l/p by scripts/lean-build.ts
// (docs/page-weight/REPORT.md 5, wave 2).
import { toolFrame } from "@/components/site-v2/tool-frame";
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/i18n/messages/en/salary-calculator";
import { localizedPath } from "@/i18n/pages";
import { publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/lib/seo-pages/kept";
import { appUrl } from "@/lib/env";
import { amountLabel, LOCALE_CURRENCY, PAY_CURRENCIES } from "@/lib/pay/amount-copy";
import { monthlyAmountsFor, payAmountPath, payAmountsFor } from "@/lib/pay/amounts";
import { cltWeekOn } from "@/lib/pay/clt";
import { DEFAULT_SCHEDULE, PAY_PERIODS } from "@/lib/pay/convert";
import { CLT_WORDS, PAGAS_WORDS } from "@/lib/pay/local-words";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { MoreTools, ToolArt, ToolBack } from "../tool-parts";
import { CltSelect } from "./salary-parts";
import { SALARY_WEEK_SLUG } from "./salary-week";
import { SALARY_NET_SLUG } from "./salary-net";
import { BR_NET_WORDS } from "@/lib/pay/br-net-words";
import { LABOR_KINDS } from "@/lib/pay/br-labor-form";
import { BR_LABOR_SLUG, BR_LABOR_WORDS } from "@/lib/pay/br-labor-words";
import { ES_NET_SLUG, ES_NET_WORDS } from "@/lib/pay/es-net-words";
import {
  MX_AGUINALDO_SLUG,
  MX_AGUINALDO_WORDS,
  MX_FINIQUITO_SLUG,
  MX_FINIQUITO_WORDS,
} from "@/lib/pay/mx-labor-words";
import { MX_NET_SLUG, MX_NET_WORDS } from "@/lib/pay/mx-net-words";
import {
  IN_HAND_HUB_PATH,
  IN_HAND_LINK,
  IN_LABOUR_META,
  IN_LINKS_TITLE,
  inLabourPath,
} from "@/lib/pay/in-copy";
import { IN_LABOUR_KINDS } from "@/lib/pay/in-labour";

export const SALARY_HUB_PATH = SEO_PATHS.salaryCalculator;

// The App Router route this page replaced, as routeTemplate() named it for analytics.
export function salaryHubRoute(locale: Locale): string {
  return locale === "en" ? SALARY_HUB_PATH : `/[lang]${SALARY_HUB_PATH}`;
}

type Faq = Messages["salaryCalculator"]["faq"];
// In the English file's order, so a translation can't reorder the questions.
const FAQ_ORDER = Object.keys(en.faq) as (keyof Faq)[];

const SCHEDULE_KEYS = ["hoursPerWeek", "daysPerWeek", "weeksPerYear"] as const;

export async function renderSalaryHub(
  locale: Locale,
  assets: LeanAssets,
  // The day the page is built for: Brazil's calculator starts on that day's legal week.
  on: Date = new Date(),
): Promise<string> {
  const [t, words, locales, published, frame] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedLocales(SALARY_HUB_PATH),
    publishedPages(locale),
    toolFrame(locale, "salaryCalculator"),
  ]);
  const href = keptLinks(locale, published);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: t.meta.title,
      description: t.meta.description,
      path: SALARY_HUB_PATH,
      locale,
      locales,
    }),
  );
  const app = freeToolJsonLd(
    {
      name: fmt(t.toolName, { brand: BRAND.name }),
      path: href(SALARY_HUB_PATH),
      description: t.intro,
    },
    appUrl(),
    locale,
  );
  const tool = t.tool;
  const inputs = {
    hoursPerWeek: { name: "h", label: tool.hours },
    daysPerWeek: { name: "d", label: tool.days },
    weeksPerYear: { name: "w", label: tool.weeks },
  };
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, SALARY_HUB_PATH),
  }));
  const currency = LOCALE_CURRENCY[locale];
  const brazil = locale === "pt-BR";
  const monthly = monthlyAmountsFor(locale);

  const main = (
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
              <div class="g3">
                <label>
                  {tool.amount}
                  <input name="a" placeholder={tool.amountPlaceholder} />
                </label>
                <label>
                  {tool.period}
                  <select name="p">
                    {PAY_PERIODS.map((period) => (
                      <option selected={period === "year"}>{tool.periods[period]}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {tool.currency}
                  <select name="c">
                    {PAY_CURRENCIES.map((code) => (
                      <option selected={code === currency}>{code}</option>
                    ))}
                  </select>
                </label>
              </div>
              {brazil ? <CltSelect today={cltWeekOn(on)} /> : null}
              <div class="g3">
                {SCHEDULE_KEYS.map((key) => {
                  const field = (
                    <label>
                      {inputs[key].label}
                      <input
                        name={inputs[key].name}
                        value={DEFAULT_SCHEDULE[key]}
                        aria-describedby={key === "weeksPerYear" ? "wh" : undefined}
                      />
                    </label>
                  );
                  if (key !== "weeksPerYear") return field;
                  return (
                    <div>
                      {field}
                      <p id="wh">{tool.weeksHint}</p>
                    </div>
                  );
                })}
              </div>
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
        <section class="f q">
          <h2>{t.faqTitle}</h2>
          <div>
            {FAQ_ORDER.map((key) => (
              <details>
                <summary>{t.faq[key].question}</summary>
                <p>{t.faq[key].answer}</p>
              </details>
            ))}
          </div>
        </section>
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
                <a href={href(payAmountPath(SALARY_NET_SLUG))}>{BR_NET_WORDS.link}</a>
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
      <section class="cs">
        <div>
          <img
            src={assets.otto.read ?? ""}
            alt={t.closing.otto}
            width="144"
            height="144"
            loading="lazy"
          />
          <h2>{t.closing.title}</h2>
          <a class="b g" href={ROUTES.dashboardJobs}>
            {t.closing.cta}
          </a>
          <p>{t.closing.note}</p>
        </div>
      </section>
      <MoreTools frame={frame} />
    </Fragment>
  );

  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts: [assets.calc], jsonLd: [app] }),
    route: salaryHubRoute(locale),
    words,
    languages,
    children: main,
  });
}

// Where scripts/lean-build.ts writes the hub, under public/: beside the folder of its amount pages.
export function salaryHubFile(locale: Locale): string {
  return `_l/p/${localeSegment(locale)}/salary.html`;
}
