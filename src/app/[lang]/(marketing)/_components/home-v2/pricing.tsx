import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { PageLink } from "@/components/site/page-link";
import { ROUTES, upgradeHref } from "@/components/site/routes";
import {
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  PLANS,
  PRICES_USD,
  PRO_TRIAL,
  RESUME_LIMITS,
  TRACKER_LIMITS,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";
import { getMessages } from "@/i18n/server";
import { billingOffer, trialOffered, type BillingOffer } from "@/lib/billing/intervals";
import { cn } from "@/lib/utils";
import { plansOnSale } from "../plan-features";
import { usd } from "../price-copy";
import { CheckResumeLink } from "./check-resume-link";
import { HOME_ANCHORS, loadHomeContext } from "./context";
import s from "./close.module.css";
import { Icon } from "./icons";
import ui from "./ui.module.css";

type CloseMessages = Messages["homeClose"];
type Words = CloseMessages["pricing"];

const bold = (chunk: string) => <b>{chunk}</b>;

export type PlanView = {
  plan: PlanId;
  audience: string;
  price: string;
  // "/ month" as shown, and as read aloud; null on Free.
  per: { shown: string; spoken: string } | null;
  note: string;
  tag: string | null;
  cta: { href: string; label: string; primary: boolean } | null;
  eachMonth: boolean;
  features: ReactNode[];
};

// The billing period a plan's button opens: monthly when it's sold, else the first one on sale.
function ctaInterval(offer: BillingOffer, plan: PaidPlanId): BillingInterval {
  return offer[plan].includes("month") ? "month" : (offer[plan][0] ?? "month");
}

// Every number below comes from src/config/plans.ts.
export function planViews(
  t: Words,
  format: Format,
  offer: BillingOffer,
  trial: boolean,
): PlanView[] {
  const count = (forms: Parameters<Format["plural"]>[0], value: number) =>
    rich(format.plural(forms, value), { b: bold });
  const words = t.features;
  const trialPrice = usd(format, PRO_TRIAL.priceUsd);
  const paid = (plan: PaidPlanId) => {
    const interval = ctaInterval(offer, plan);
    const yearly = interval === "month" && offer[plan].includes("year");
    const onTrial = trial && plan === PRO_TRIAL.plan;
    return {
      price: usd(format, PRICES_USD[plan][interval]),
      per:
        interval === "month"
          ? { shown: t.perMonth, spoken: t.perMonthSpoken }
          : { shown: t.perYear, spoken: t.perYearSpoken },
      note: yearly ? fmt(t.yearly, { price: usd(format, PRICES_USD[plan].year) }) : "",
      tag: onTrial
        ? fmt(t.trialTag, { price: trialPrice, days: format.number(PRO_TRIAL.days) })
        : null,
      cta: {
        href: upgradeHref(plan, onTrial ? PRO_TRIAL.interval : interval),
        label: onTrial
          ? fmt(t.tryFor, { plan: PLANS[plan].name, price: trialPrice })
          : fmt(t.choose, { plan: PLANS[plan].name }),
        primary: plan === "pro",
      },
      eachMonth: true,
    };
  };
  const views: Record<PlanId, () => PlanView> = {
    free: () => ({
      plan: "free",
      audience: t.audience.free,
      price: usd(format, 0),
      per: null,
      note: t.noCard,
      tag: null,
      cta: null,
      eachMonth: false,
      features: [
        rich(words.check, { b: bold }),
        count(words.fixes, PLANS.free.limits.fix),
        count(words.tailored, PLANS.free.limits.tailor),
        rich(words.matches, { b: bold }, { count: format.number(FREE_JOB_MATCHES) }),
        fmt(words.freeFiles, {
          resumes: format.plural(words.resumes, RESUME_LIMITS.free),
          templates: format.plural(words.templates, FREE_TEMPLATES.length),
        }),
      ],
    }),
    pro: () => ({
      plan: "pro",
      audience: t.audience.pro,
      ...paid("pro"),
      features: [
        rich(words.everyMatch, { b: bold }),
        rich(words.fill, { b: bold }),
        count(words.tailored, PLANS.pro.limits.tailor),
        count(words.fixes, PLANS.pro.limits.fix),
        fmt(words.proFiles, { resumes: format.plural(words.resumes, RESUME_LIMITS.pro) }),
      ],
    }),
    max: () => ({
      plan: "max",
      audience: t.audience.max,
      ...paid("max"),
      features: [
        fmt(words.everything, { plan: PLANS.pro.name }),
        count(words.tailored, PLANS.max.limits.tailor),
        count(words.fixes, PLANS.max.limits.fix),
        [
          format.plural(words.resumes, RESUME_LIMITS.max),
          format.plural(words.tracked, TRACKER_LIMITS.max),
        ].join(", "),
      ],
    }),
  };
  return plansOnSale(offer).map((plan) => views[plan]());
}

// Start free, pay when the hunt gets busy: the three plans, from the plan rules.
export async function HomePricing() {
  const [{ pricing: t, cta }, { format, href }] = await Promise.all([
    getMessages("homeClose"),
    loadHomeContext(),
  ]);
  const offer = billingOffer();
  const trial = trialOffered() && offer[PRO_TRIAL.plan].length > 0;
  const trialPrice = usd(format, PRO_TRIAL.priceUsd);
  const notes = [
    t.notes.dollars,
    trial ? format.plural(t.notes.trial, PRO_TRIAL.limits.tailor, { price: trialPrice }) : null,
    t.notes.cancel,
  ].filter((note) => note !== null);
  return (
    <section
      id={HOME_ANCHORS.pricing}
      aria-labelledby="pricing-title"
      className={cn(s.sec, ui.rail)}
    >
      <div className={ui.wrap}>
        <div className={s.headSplit}>
          <div>
            <span className={ui.eyebrow}>
              <Icon name="spark" />
              {t.eyebrow}
            </span>
            <h2 id="pricing-title" className={ui.h2}>
              {t.title} <span className={ui.dim}>{t.dim}</span>
            </h2>
          </div>
          <div>
            <p className={ui.lead}>
              {rich(
                t.lead,
                { b: bold },
                {
                  free: PLANS.free.name,
                  pro: PLANS.pro.name,
                  matches: format.number(FREE_JOB_MATCHES),
                },
              )}
              {trial
                ? ` ${fmt(t.trialLead, {
                    pro: PLANS[PRO_TRIAL.plan].name,
                    days: format.number(PRO_TRIAL.days),
                    price: trialPrice,
                  })}`
                : null}
            </p>
            <PageLink href={href(ROUTES.pricing)} className={s.more}>
              {t.compare}
              <Icon name="arrow" />
            </PageLink>
          </div>
        </div>
        <div className={s.plans}>
          {planViews(t, format, offer, trial).map((view) => (
            <div key={view.plan} className={cn(s.plan, view.plan === "pro" && s.pro)}>
              <div className={s.planH}>
                <h3>{PLANS[view.plan].name}</h3>
                {view.tag ? <span className={s.trial}>{view.tag}</span> : null}
              </div>
              <p className={s.planFor}>{view.audience}</p>
              <p className={s.price}>
                <b className={ui.num}>{view.price}</b>
                {view.per ? (
                  <>
                    <span aria-hidden="true" className={s.per}>
                      {view.per.shown}
                    </span>
                    <span className="sr-only">{view.per.spoken}</span>
                  </>
                ) : null}
              </p>
              <p className={s.priceN}>{view.note}</p>
              {view.cta ? (
                <IntentLink
                  href={view.cta.href}
                  className={cn(
                    ui.btn,
                    view.plan === "max" ? s.planBtnMax : view.cta.primary ? ui.btnPri : ui.btnGhost,
                    s.planBtn,
                  )}
                >
                  {view.cta.label}
                </IntentLink>
              ) : (
                <CheckResumeLink copy={cta} className={cn(ui.btn, ui.btnGhost, s.planBtn)} />
              )}
              <div className={s.feats}>
                {view.eachMonth ? <p className={s.featsK}>{t.eachMonth}</p> : null}
                <ul className={s.featsList}>
                  {view.features.map((feature, index) => (
                    <li key={index}>
                      <Icon name="check" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
        <ul className={s.priceFoot}>
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
