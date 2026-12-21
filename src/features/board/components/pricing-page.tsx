"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { MERCHANT } from "@/components/marketing/merchant";
import { promoLine } from "@/features/billing/components/promo-line";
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
} from "@/features/billing/lib/promo-code";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { Check } from "./check";
import { Drawing } from "./drawing";
import { BOARD_PATHS, useBoardHref } from "./links";
import { ProPanel, useGetPro } from "./pro-panel";
import { buyInstead } from "./pro-sheet";
import { SiteNav } from "./site-nav";
import { ToolDrawing } from "./tool-drawing";
import type { TOOL_SETS } from "./tool-sets";
import { btn, H2 } from "./ui";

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

type ProArt = (typeof TOOL_SETS)["pro"][number];
// Each with its pen drawing (scripts/assets/drawings/tool-sets.mjs). The first is why people pay, so it leads.
const proGets = ({ proGets: t }: Messages["boardPricing"]): { art: ProArt; line: string }[] => [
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
    <div className="board">
      <SiteNav active="pricing" fixture={fixture} />
      <main id="main" className="mx-auto max-w-310 px-10 max-sm:px-4 max-sm:py-0">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-6 pt-3.5 pb-6 max-[861px]:grid-cols-1 [&_h1]:m-0 [&_h1]:font-title [&_h1]:text-[42px] [&_h1]:leading-[1.1] [&_h1]:font-normal [&_h1]:tracking-[-0.02em] [&_h1]:text-balance [&_h1]:text-neutral-950 max-sm:[&_h1]:text-[34px] [&_p]:mx-0 [&_p]:mt-2 [&_p]:mb-0 [&_p]:max-w-[56ch] [&_p]:text-[16px] [&_p]:leading-[1.55] [&_p]:text-pretty [&_p]:text-neutral-600 max-sm:[&_p]:text-[15.5px] [&_p_b]:font-semibold [&_p_b]:text-neutral-950 [&_p_b]:tabular-nums">
          <div>
            <h1>{t.h1}</h1>
            <p>{t.lede}</p>
            {promo ? (
              <p className="mt-3 font-semibold text-neutral-950" role="status">
                {promoLine(promoWords, format, promo)}
              </p>
            ) : null}
          </div>
          <Drawing name="pricing" width={920} height={741} />
        </header>

        <section className="grid grid-cols-[minmax(0,1fr)_400px] gap-x-10 gap-y-0 rounded-[28px] bg-white py-2.5 pr-2.5 pl-9 shadow-line max-[1061px]:grid-cols-[minmax(0,1fr)_350px] max-[1061px]:gap-x-7 max-[1061px]:gap-y-0 max-[1061px]:pl-7 max-[761px]:grid-cols-1 max-[761px]:p-2 [&>div:first-child]:[grid-area:1/2] max-[761px]:[&>div:first-child]:[grid-area:auto]">
          <ProPanel
            pro={getPro}
            label={fmt(pro.get, { period: pro.period[chosen] })}
            fine={`${pro.renews[chosen]} ${t.usd}`}
          />
          <div className="self-center py-6 max-[761px]:px-3.5 max-[761px]:pt-6 max-[761px]:pb-5 [&_h3]:m-0 [&_h3]:font-title [&_h3]:text-[25px] [&_h3]:leading-[1.15] [&_h3]:font-normal">
            <h3>{pro.adds}</h3>
            <ul className="mt-6.5 grid grid-cols-2 gap-x-7 gap-y-5.5 max-[1061px]:grid-cols-1 max-[1061px]:gap-4 [&_li]:grid [&_li]:grid-cols-[auto_minmax(0,1fr)] [&_li]:items-center [&_li]:gap-3.5 [&_li]:text-[14.5px] [&_li]:leading-[1.45] [&_li]:text-pretty [&_li:first-child]:col-span-full [&_li:first-child]:text-[17px] [&_li:first-child]:font-medium [&_li>span:first-child]:mx-[3.5px] [&_li>span:first-child]:w-11.25">
              {proGets(t).map(({ art, line }) => (
                <li key={art}>
                  <ToolDrawing set="pro" art={art} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-[150px_minmax(0,1fr)_auto] items-center gap-x-9 gap-y-6 rounded-[28px] bg-white px-9 py-7 shadow-line max-[1061px]:grid-cols-[minmax(0,1fr)_auto] max-[1061px]:px-7 max-[1061px]:py-6.5 max-[761px]:grid-cols-1 max-[761px]:px-5.5 max-[761px]:py-6">
          <div>
            <h2 className="font-title text-[30px] leading-[1.15] font-normal">{t.free}</h2>
            <p className="text-[15px] text-[#3d4468]">
              <b className="mr-1 text-[42px] leading-[1.1] font-medium tracking-[-0.035em] text-neutral-950 tabular-nums">
                $0
              </b>
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-x-7 gap-y-2.75 text-[14.5px] leading-[1.45] text-neutral-950 max-[1061px]:col-span-full max-[1061px]:row-start-2 max-[761px]:row-[auto] max-[761px]:grid-cols-1 [&_svg]:mt-[3.5px] [&_svg]:text-pen-600">
            {freeGets(t, format).map((line) => (
              <li className="grid grid-cols-[15px_minmax(0,1fr)] gap-2.75 text-pretty" key={line}>
                <Check />
                {line}
              </li>
            ))}
          </ul>
          <a className={btn("light", "lg")} href={linkTo(BOARD_PATHS.jobs, fixture)}>
            {t.browse}
          </a>
        </section>

        <section className="grid grid-cols-[260px_minmax(0,1fr)] gap-10 pt-11 last:pb-27.5 max-[901px]:grid-cols-1 max-[901px]:gap-3.5 max-sm:pt-8.5">
          <h2 className={H2}>{t.questions}</h2>
          <div className="rounded-[28px] bg-white px-7 py-2 shadow-line max-[761px]:px-4.5 max-[761px]:py-1">
            {QUESTIONS.map((key) => (
              <details
                className="border-t border-neutral-200 first:border-t-0 last:border-b-0 last:border-neutral-200"
                key={key}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4.25 text-[15px] font-medium after:text-[20px] after:font-[300] after:text-soft after:transition-[transform] after:duration-200 after:content-['+'] in-[details:first-child]:pt-4.25 in-[details[open]]:after:[transform:rotate(45deg)] [&::-webkit-details-marker]:hidden">
                  {t.faq[key].q}
                </summary>
                <p className="-mt-1.5 mb-5 max-w-160 text-[15px] leading-[1.6] text-neutral-600">
                  {rich(
                    t.faq[key].a,
                    {
                      // The refund answer's two links: the seller's buyer terms, then our own policy.
                      link: (chunk, index) =>
                        index === 0 ? (
                          <a
                            className="text-neutral-950 underline underline-offset-3"
                            href={MERCHANT.buyerTermsUrl}
                          >
                            {chunk}
                          </a>
                        ) : (
                          <a
                            className="text-neutral-950 underline underline-offset-3"
                            href={linkTo(ROUTES.refunds, fixture)}
                          >
                            {chunk}
                          </a>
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
