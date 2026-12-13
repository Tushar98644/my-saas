/** @jsxImportSource @/lean */
// The pricing page (/pricing, and each language that publishes it) as plain HTML, printed by the ISR route handler in
// src/app/[lang]/(marketing)/pricing/route.ts (docs/page-weight/REPORT.md 5, wave 9): the words, links and plan
// cards of the App Router page it replaced, signed out. Its own script (src/lean/client/pricing.ts) does what the
// page's client islands did: the monthly/yearly switch, a signed-in visitor's plan (badges, buttons, notes, the
// closing panel), and the promo line for a ?code= link. The output depends only on the language, the offer and the
// day's job counts, so an unchanged day never rewrites the cache entry.
import type { Metadata } from "next";
import { billingFaq } from "@/app/[lang]/(marketing)/pricing/billing-faq";
import { pricingMeta } from "@/app/[lang]/(marketing)/pricing/_components/pricing-meta";
import { planRows, type PlanCell } from "@/app/[lang]/(marketing)/pricing/_components/plan-rows";
import { closingCta, planCards, priceOf } from "@/app/[lang]/(marketing)/_components/plan-ctas";
import { planCopy, plansOnSale } from "@/app/[lang]/(marketing)/_components/plan-features";
import { creditCopy, priceCopy } from "@/app/[lang]/(marketing)/_components/price-copy";
import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { PAID_PLANS, PLANS, type BillingInterval, type PaidPlanId } from "@/config/plans";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import type { JobCounts } from "@/lib/job-feed/counts";
import { softwareJsonLd } from "@/lib/seo/json-ld";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { renderNotFound } from "./not-found";
import { PlanCardView } from "./plan-card";

const PRICING_PATH = ROUTES.pricing;

// The App Router route this page replaced, as routeTemplate() names it for analytics.
export function pricingRoute(locale: Locale): string {
  return locale === "en" ? PRICING_PATH : `/[lang]${PRICING_PATH}`;
}

// What the page reads besides its words: the offer and trial as the billing settings have them (env), whether
// credit is on sale, and the day's job counts (a failed read gives the round fallback counts, as today).
export type PricingData = {
  offer: Record<PaidPlanId, BillingInterval[]>;
  trial: boolean;
  credit: boolean;
  jobCounts: JobCounts;
};

// The ids the pricing script finds its parts by.
export const PRICING_IDS = {
  promo: "yp",
  plans: "yl",
  closing: "yj",
} as const;

type RichTags = Partial<Record<"b" | "link", (chunk: string, index: number) => Html>>;

// src/i18n/rich.tsx for lean HTML: <b>…</b> and <link>…</link> become elements, read before {values} go in.
function rich(template: string, tags: RichTags, values?: Record<string, string>): Html[] {
  const fill = (text: string) => (values ? fmt(text, values) : text);
  const parts: (Html | string)[] = [];
  const seen: Record<string, number> = {};
  let last = 0;
  for (const match of template.matchAll(/<(b|link)>([\s\S]*?)<\/\1>/g)) {
    const [whole, tag = "", inner = ""] = match;
    const index = seen[tag] ?? 0;
    seen[tag] = index + 1;
    if (match.index > last) parts.push(fill(template.slice(last, match.index)));
    const render =
      tags[tag as "b" | "link"] ??
      (tag === "b" ? (chunk: string) => <strong>{chunk}</strong> : (chunk: string) => <>{chunk}</>);
    parts.push(render(fill(inner), index));
    last = match.index + whole.length;
  }
  parts.push(fill(template.slice(last)));
  return parts.map((part) => (typeof part === "string" ? <>{part}</> : part));
}

function Cell({
  value,
  included,
  notIncluded,
}: {
  value: PlanCell;
  included: string;
  notIncluded: string;
}) {
  if (value === true)
    return (
      <>
        <i class="yi"></i>
        <span class="sr">{included}</span>
      </>
    );
  if (value === false)
    return (
      <>
        <i class="yd"></i>
        <span class="sr">{notIncluded}</span>
      </>
    );
  return <span>{value}</span>;
}

// The page's own metadata (title, description, canonical and languages), as its App Router page's generateMetadata.
export async function pricingMetadata(locale: Locale, trial: boolean): Promise<Metadata> {
  const [t, locales] = await Promise.all([
    loadMessages(locale, "pricing"),
    publishedLocales(PRICING_PATH),
  ]);
  const meta = pricingMeta(t, formatFor(locale), trial);
  return pageMetadata({ ...meta, path: PRICING_PATH, locale, locales });
}

export async function renderPricing(
  locale: Locale,
  data: PricingData,
  assets: LeanAssets,
): Promise<string> {
  const [t, common, words, locales, published] = await Promise.all([
    loadMessages(locale, "pricing"),
    loadMessages(locale, "common"),
    shellWords(locale),
    publishedLocales(PRICING_PATH),
    publishedPages(locale),
  ]);
  const format = formatFor(locale);
  const href = localizer(locale, published);
  const { offer, trial, credit, jobCounts } = data;
  const metadata = await withRootMetadata(locale, await pricingMetadata(locale, trial));
  const jsonLd = softwareJsonLd(offer, appUrl(), {
    language: locale,
    description: common.brand.description,
    home: href(ROUTES.home),
    pricing: href(PRICING_PATH),
  });
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, PRICING_PATH),
  }));

  const cardsT = { prices: t.prices, features: t.features, plans: t.plans, copy: t.copy };
  const plans = plansOnSale(offer);
  const renewals = [...new Set(PAID_PLANS.flatMap((plan) => offer[plan]))];
  // Signed out, monthly: what the App Router page printed before its islands knew the visitor.
  const { cards, intervals, first } = planCards({
    t: cardsT,
    format,
    plans,
    offer,
    picked: "month",
    trial,
    viewer: null,
  });
  const ordered = first
    ? [
        ...cards.filter((card) => card.plan === first),
        ...cards.filter((card) => card.plan !== first),
      ]
    : cards;
  const closing = closingCta({ t: cardsT, format, offer, trial, viewer: null });
  const page = t.page;
  const table = t.table;
  const groups = planRows(table, format);
  const faq = billingFaq(t, format, href, credit).map((item) =>
    item.question === t.faq.refund.question
      ? {
          question: item.question,
          answer: rich(
            t.faq.refund.answer,
            {
              link: (chunk, index) => (
                <a href={index === 0 ? MERCHANT.buyerTermsUrl : href(ROUTES.refunds)}>{chunk}</a>
              ),
            },
            { merchant: MERCHANT.name },
          ),
        }
      : { question: item.question, answer: <>{String(item.answer)}</> },
  );
  const fairLimits = rich(t.plans.fairLimits, {
    link: (chunk) => <a href={href(ROUTES.terms)}>{chunk}</a>,
  });
  const otto = assets.pricing?.otto ?? "";
  const mark = assets.pricing?.mark ?? "";

  const main = (
    <Fragment>
      <div class="yw">
        <div class="yh">
          <h1>
            {page.title} <em class="display-em">{page.titleEm}</em>
          </h1>
          <p>{page.intro}</p>
          <p id={PRICING_IDS.promo} hidden></p>
        </div>
        <div id={PRICING_IDS.plans} data-o={JSON.stringify(offer)} data-t={trial ? "1" : undefined}>
          <div class="yt">
            <img src={otto} alt="" width="96" height="96" />
            <fieldset hidden={intervals.length < 2}>
              <legend class="sr">{t.plans.howOften}</legend>
              <div>
                {(["month", "year"] as const)
                  .filter((interval) => intervals.length < 2 || intervals.includes(interval))
                  .map((interval) => (
                    <label>
                      <input
                        type="radio"
                        name="iv"
                        value={interval}
                        checked={interval === "month"}
                        class="sr"
                      />
                      <span>{t.prices.intervalNames[interval]}</span>
                    </label>
                  ))}
              </div>
            </fieldset>
          </div>
          <div class={plans.length >= 3 ? "yg" : "yg y4"}>
            {ordered.map((card) => (
              <PlanCardView
                card={card}
                copy={planCopy(cardsT, format, card.plan, "month", jobCounts)}
                price={priceOf(cardsT, format, card.plan, card.interval)}
                labels={t.plans}
                leads={first !== null}
              />
            ))}
          </div>
          <p class="yf">{fairLimits}</p>
        </div>
        <div class="yo">
          <span>
            <img src={mark} alt="" width="20" height="20" />
          </span>
          <div>
            <p>
              <b>{BRAND.mascotName}</b>
            </p>
            <p>{page.otto}</p>
          </div>
        </div>
        <p class="yu">
          {fmt(page.footnote, { periods: priceCopy(t, format).renewalPeriods(renewals) })}
        </p>
        {credit ? <p class="yu">{creditCopy(t.credit, format).pricingLine()}</p> : null}
      </div>
      <div aria-hidden="true" class="yx"></div>
      <section aria-labelledby="compare-plans-title" class="ys">
        <h2 id="compare-plans-title">{table.title}</h2>
        <p class="y5">{table.intro}</p>
        <div role="region" aria-labelledby="compare-plans-title" tabindex="0" class="yr">
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span class="sr">{table.whatYouGet}</span>
                </th>
                {plans.map((plan) => (
                  <th scope="col">{PLANS[plan].name}</th>
                ))}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody>
                <tr>
                  <th scope="colgroup" colspan={plans.length + 1}>
                    <span>{group.title}</span>
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr>
                    <th scope="row">
                      <span>{row.label}</span>
                      {row.detail ? <span>{row.detail}</span> : null}
                    </th>
                    {plans.map((plan) => (
                      <td>
                        <Cell
                          value={row.cells[plan]}
                          included={table.included}
                          notIncluded={table.notIncluded}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>
      <div aria-hidden="true" class="yx"></div>
      <section aria-labelledby="billing-faq-title" class="ys q y6">
        <h2 id="billing-faq-title">{page.billingQuestions}</h2>
        <div>
          {faq.map((item) => (
            <details>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <div id={PRICING_IDS.closing} hidden={!closing}>
        <div aria-hidden="true" class="yx"></div>
        <div class="ys">
          <div class="yj">
            <span>
              <img
                alt=""
                loading="lazy"
                width="60"
                height="60"
                decoding="async"
                srcset="/_next/image?url=%2Fbrand%2Fotto-sensei-icon-512.png&w=64&q=75 1x, /_next/image?url=%2Fbrand%2Fotto-sensei-icon-512.png&w=128&q=75 2x"
                src="/_next/image?url=%2Fbrand%2Fotto-sensei-icon-512.png&w=128&q=75"
              />
            </span>
            <div>
              <a class="b p" href={closing?.href ?? ""}>
                {closing?.label ?? ""}
              </a>
              <a class="b g" href={ROUTES.studio}>
                {page.closingStudio}
              </a>
            </div>
          </div>
        </div>
      </div>
    </Fragment>
  );

  const script = assets.pricing?.js[locale];
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, jsonLd: [jsonLd], scripts: script ? [script] : [] }),
    route: pricingRoute(locale),
    words,
    languages,
    children: main,
  });
}

type PricingPageResult = { status: 200 | 404; html: string };

// What the route handler answers for /<lang>/pricing. Route handlers get no layouts, so the language
// ([lang]/layout.tsx) and publishing (requirePublished) checks are here, before anything is read.
export async function pricingPageFor(
  segment: string,
  load: () => Promise<PricingData>,
  assets: LeanAssets,
): Promise<PricingPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : null;
  if (!locale || !(await isPublished(locale, PRICING_PATH))) {
    const language = locale ?? "en";
    return { status: 404, html: await renderNotFound(language, pricingRoute(language), assets) };
  }
  return { status: 200, html: await renderPricing(locale, await load(), assets) };
}
