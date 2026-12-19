"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { promoLine } from "@/components/pricing/promo-line";
import { DEFAULT_INTERVAL, FREE_JOB_MATCHES, PLANS, RESUME_LIMITS } from "@/config/plans";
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
import { ProPanel, useGetPro } from "./pro-panel";
import { buyInstead } from "./pro-sheet";
import { SiteNav } from "./site-nav";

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

// Each with its pen drawing (public/board/tools). The first is why people pay, so it leads.
const proGets = ({ proGets: t }: Messages["boardPricing"]): { art: string; line: string }[] => [
  { art: "who-is-hiring", line: t.links },
  { art: "job-match", line: fmt(t.fit, { count: FREE_JOB_MATCHES }) },
  { art: "resume-builder", line: fmt(t.resumes, { count: PLANS.pro.limits.tailor }) },
  { art: "interview-emails", line: fmt(t.letters, { count: PLANS.pro.limits.letter }) },
  { art: "extension", line: t.forms },
  { art: "application-tracker", line: t.saved },
  {
    art: "resume-templates",
    line: fmt(t.formats, { formats: TEMPLATE_IDS.length, resumes: RESUME_LIMITS.pro }),
  },
];

const QUESTIONS = ["cancel", "refund", "tax", "payments", "change", "resumes"] as const;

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
  const getPro = useGetPro(DEFAULT_INTERVAL);
  const { buy, chosen } = getPro;
  // Before any effect runs: the nav's own reads ?pro= when someone comes back from signing in.
  useLayoutEffect(() => buyInstead((period) => void buy(period ?? chosen)), [buy, chosen]);
  return (
    <div className={s.root}>
      <SiteNav active="pricing" fixture={fixture} />
      <main id="main" className={s.wrap}>
        <header className={cn(g.head, g.headArt, g.headPrice)}>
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

        <section className={cn(s.card, g.proCard)}>
          <ProPanel
            pro={getPro}
            label={fmt(pro.get, { period: pro.period[chosen] })}
            fine={`${pro.renews[chosen]} ${t.usd}`}
          />
          <div className={g.proWhat}>
            <h3>{pro.adds}</h3>
            <ul className={cn(s.proGets, g.proGets)}>
              {proGets(t).map(({ art, line }) => (
                <li key={art}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/board/tools/${art}.webp`} alt="" width={52} height={52} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={cn(s.card, g.freeCard)}>
          <div>
            <h2>{t.free}</h2>
            <p className={s.planPrice}>
              <b>$0</b>
            </p>
          </div>
          <ul className={g.gets}>
            {freeGets(t, format).map((line) => (
              <li key={line}>
                <Check />
                {line}
              </li>
            ))}
          </ul>
          <a className={cn(s.btn, s.line, s.big)} href={linkTo(BOARD_PATHS.jobs, fixture)}>
            {t.browse}
          </a>
        </section>

        <section className={g.split}>
          <h2>{t.questions}</h2>
          <div className={cn(s.card, s.faq, g.faq, g.faqCard)}>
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
