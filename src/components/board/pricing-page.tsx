"use client";

import { useEffect, useState } from "react";
import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { promoLine } from "@/components/pricing/promo-line";
import {
  DEFAULT_INTERVAL,
  FREE_JOB_MATCHES,
  PLANS,
  PRICES_USD,
  RESUME_LIMITS,
  type BillingInterval,
} from "@/config/plans";
import { ROUTES } from "@/components/site/routes";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { rich } from "@/i18n/rich";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { PromoResponse } from "@/lib/api/types";
import {
  parsePromoCode,
  PROMO_PARAM,
  promoCodeFromCookies,
  type PromoOffer,
} from "@/lib/billing/promo-code";
import { TEMPLATE_IDS } from "@/lib/resume/schema";
import { cn } from "@/lib/utils";
import { Check } from "./check";
import { Drawing } from "./drawing";
import s from "./board.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import g from "./pages.module.css";
import { openProSheet } from "./pro-sheet";
import { SiteNav } from "./site-nav";

// months: compared with paying by the month for as long.
const PERIODS: { id: BillingInterval; weeks: number; months?: number }[] = [
  { id: "2week", weeks: 2 },
  { id: "month", weeks: 52 / 12 },
  { id: "3month", weeks: 13, months: 3 },
];

const dollars = (n: number) => `$${n.toFixed(2).replace(".00", "")}`;

const freeGets = (
  { freeGets: t }: Messages["boardPricing"],
  { plural }: Pick<Format, "plural">,
): string[] => [
  t.jobs,
  t.pages,
  fmt(t.fit, { count: FREE_JOB_MATCHES }),
  plural(t.resume, RESUME_LIMITS.free, { tailor: PLANS.free.limits.tailor }),
  t.track,
  t.tools,
];

const proGets = ({ proGets: t }: Messages["boardPricing"]): string[] => [
  fmt(t.fit, { count: FREE_JOB_MATCHES }),
  t.links,
  fmt(t.resumes, { count: PLANS.pro.limits.tailor }),
  fmt(t.letters, { count: PLANS.pro.limits.letter }),
  t.forms,
  t.saved,
  fmt(t.formats, { formats: TEMPLATE_IDS.length, resumes: RESUME_LIMITS.pro }),
];

const QUESTIONS = ["cancel", "refund", "tax", "payments", "change", "resumes"] as const;

function Gets({ lines }: { lines: string[] }) {
  return (
    <ul className={g.gets}>
      {lines.map((line) => (
        <li key={line}>
          <Check />
          {line}
        </li>
      ))}
    </ul>
  );
}

// The offer of a ?code= link, or of the cookie one left: checkout takes it off, so the page says so first.
function usePromo(): PromoOffer | null {
  const [offer, setOffer] = useState<PromoOffer | null>(null);
  useEffect(() => {
    const code =
      parsePromoCode(new URLSearchParams(window.location.search).get(PROMO_PARAM)) ??
      promoCodeFromCookies(document.cookie);
    if (!code) return;
    const controller = new AbortController();
    fetch(`/api/billing/promo?code=${encodeURIComponent(code)}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<PromoResponse>) : null))
      .then((answer) => {
        if (answer?.promo) setOffer(answer.promo);
      })
      // The price stands as printed; checkout still applies the code.
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  return offer;
}

export function PricingPage({ fixture = false }: { fixture?: boolean }) {
  const linkTo = useBoardHref();
  const format = useFormat();
  const t = useMessages("boardPricing");
  const { pro } = useMessages("boardFrame");
  const promoWords = useMessages("promo");
  const promo = usePromo();
  const [picked, setPicked] = useState<BillingInterval>(DEFAULT_INTERVAL);
  const month = PRICES_USD.pro.month;
  const chosen = PERIODS.find(({ id }) => id === picked) ?? PERIODS[1]!;
  return (
    <div className={s.root}>
      <SiteNav active="pricing" fixture={fixture} />
      <main id="main" className={s.wrap}>
        <header className={cn(g.head, g.headArt, g.headTop)}>
          <div>
            <h1>{t.h1}</h1>
            <p>{t.lede}</p>
            {promo ? (
              <p className={g.promo} role="status">
                {promoLine(promoWords, format, promo)}
              </p>
            ) : null}
          </div>
          <Drawing name="pricing" width={920} height={741} />
        </header>

        <div className={g.plans}>
          <section className={cn(s.card, g.plan)}>
            <h2>{t.free}</h2>
            <p className={g.planPrice}>
              <b>$0</b>
            </p>
            <Gets lines={freeGets(t, format)} />
            <a
              className={cn(s.btn, s.line, s.big, g.planGo)}
              href={linkTo(BOARD_PATHS.jobs, fixture)}
            >
              {t.browse}
            </a>
          </section>
          <section className={cn(s.card, g.plan, g.planPro)}>
            <div className={g.planWhat}>
              <h2>Pro</h2>
              <p className={g.planPrice} aria-live="polite">
                <b>${PRICES_USD.pro[chosen.id]}</b> {t.per[chosen.id]}
              </p>
              <p className={g.planAdds}>{t.adds}</p>
              <Gets lines={proGets(t)} />
            </div>
            <div className={g.planPick}>
              <fieldset className={s.proPick}>
                <legend>{pro.howLong}</legend>
                {PERIODS.map(({ id, weeks, months }) => {
                  const price = PRICES_USD.pro[id];
                  const saved = months ? month * months - price : 0;
                  return (
                    <label key={id} className={s.proOpt}>
                      <input
                        type="radio"
                        name="pro-length"
                        value={id}
                        checked={picked === id}
                        onChange={() => setPicked(id)}
                      />
                      <span>
                        <b>
                          {pro.period[id]}
                          {id === DEFAULT_INTERVAL ? (
                            <span className={g.tag}>{t.suggested}</span>
                          ) : saved > 0 ? (
                            <span className={cn(g.tag, g.tagSave)}>
                              {fmt(t.save, { amount: dollars(saved) })}
                            </span>
                          ) : null}
                        </b>
                        <small>{fmt(pro.perWeek, { price: dollars(price / weeks) })}</small>
                      </span>
                      <b className={s.proPrice}>${price}</b>
                    </label>
                  );
                })}
              </fieldset>
              <button
                type="button"
                className={cn(s.btn, s.fern, s.big, s.wide)}
                onClick={() => openProSheet(undefined, chosen.id)}
              >
                {fmt(t.get, { period: pro.period[chosen.id] })}
              </button>
              <p className={s.proFine}>
                {pro.renews[chosen.id]} {t.usd}
              </p>
            </div>
          </section>
        </div>

        <section className={g.split}>
          <h2>{t.questions}</h2>
          <div className={cn(s.faq, g.faq)}>
            {QUESTIONS.map((key) => (
              <details key={key}>
                <summary>{t.faq[key].q}</summary>
                <p>
                  {rich(
                    t.faq[key].a,
                    {
                      // The refund answer's two links: the seller's buyer terms, then our own policy.
                      link: (chunk, index) =>
                        index === 0 ? (
                          <a href={MERCHANT.buyerTermsUrl}>{chunk}</a>
                        ) : (
                          <a href={linkTo(ROUTES.refunds, fixture)}>{chunk}</a>
                        ),
                    },
                    { merchant: MERCHANT.name, prefix: MERCHANT.statementPrefix },
                  )}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
