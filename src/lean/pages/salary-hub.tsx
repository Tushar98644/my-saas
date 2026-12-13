/** @jsxImportSource @/lean */
// The salary hub (/salary-to-hourly-calculator) as plain HTML: the calculator, its questions and links to all
// 270 amount pages, as the App Router page printed them, written to public/_l/p by scripts/lean-build.ts
// (docs/page-weight/REPORT.md 5, wave 2).
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/i18n/messages/en/salary-calculator";
import { localizedPath, localizer } from "@/i18n/pages";
import { publishedLocales, publishedPages } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import { amountLabel, LOCALE_CURRENCY, PAY_CURRENCIES } from "@/lib/pay/amount-copy";
import { PAY_AMOUNTS, payAmountPath } from "@/lib/pay/amounts";
import { DEFAULT_SCHEDULE, PAY_PERIODS } from "@/lib/pay/convert";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";

export const SALARY_HUB_PATH = SEO_PATHS.salaryCalculator;

// The App Router route this page replaced, as routeTemplate() named it for analytics.
export function salaryHubRoute(locale: Locale): string {
  return locale === "en" ? SALARY_HUB_PATH : `/[lang]${SALARY_HUB_PATH}`;
}

type Faq = Messages["salaryCalculator"]["faq"];
// In the English file's order, so a translation can't reorder the questions.
const FAQ_ORDER = Object.keys(en.faq) as (keyof Faq)[];

const SCHEDULE_KEYS = ["hoursPerWeek", "daysPerWeek", "weeksPerYear"] as const;

export async function renderSalaryHub(locale: Locale, assets: LeanAssets): Promise<string> {
  const [t, words, locales, published] = await Promise.all([
    loadMessages(locale, "salaryCalculator"),
    shellWords(locale),
    publishedLocales(SALARY_HUB_PATH),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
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

  const main = (
    <Fragment>
      <header class="h">
        <p>{t.eyebrow}</p>
        <h1>
          {t.title} <em class="display-em">{t.titleEm}</em>
        </h1>
        <p class="l">{t.intro}</p>
      </header>
      <div class="w">
        <div class="k">
          <div>
            <form
              class="z"
              data-l={PAY_PERIODS.map((period) => tool.result.rows[period]).join("|")}
              data-i={tool.invalid}
              data-n={tool.result.note}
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
        <section class="f c">
          <h2>{t.common.title}</h2>
          {(["hour", "year"] as const).map((period) => (
            <Fragment>
              <h3>{period === "hour" ? t.common.hourly : t.common.yearly}</h3>
              <ul>
                {PAY_AMOUNTS.filter((item) => item.period === period).map((item) => (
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
