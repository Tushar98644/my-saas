// The lean pricing page's own script (src/lean/pages/pricing.tsx), built once per language by
// src/lean/pricing-build.ts with that language's plan words baked in. It does what the App Router page's islands did
// (PricingPlans, its closing panel and the promo note, now deleted), with the same rules (plan-ctas.ts) and the same card
// templates as the page (src/lean/pages/plan-card.tsx):
// - the monthly/yearly switch prints each card's price, button and notes for the period picked;
// - a visitor with the session hint (otto_si) is asked for (/api/me) and gets their own cards: their plan's badge,
//   the button that upgrades them or the link to manage it, and no closing panel once they pay;
// - a ?code= link, or the cookie one left, shows its offer under the intro once /api/billing/promo confirms it.
import { SESSION_HINT_COOKIE } from "@/components/account/session-hint";
import {
  closingCta,
  planCards,
  priceOf,
  type PlanCardState,
  type PlanMessages,
  type PlanViewer,
} from "@/app/[lang]/(marketing)/_components/plan-ctas";
import { promoLine } from "@/components/pricing/promo-line";
import { PLAN_ORDER, type BillingInterval, type PaidPlanId, type PlanId } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { MeResponse, PromoResponse } from "@/lib/api/types";
import { parsePromoCode, PROMO_PARAM, promoCodeFromCookies } from "@/lib/billing/promo-code";
import { CardHead, CardPrice, cardClass } from "../pages/plan-card";

// What the cards print in the browser: pricing.prices and .plans, the free plan's note, and the promo words.
export type PricingWords = Pick<Messages["pricing"], "prices" | "plans"> & {
  copy: { free: { note: string } };
  promo: Messages["promo"];
};

declare const __PRICING_WORDS__: PricingWords;

type Offer = Record<PaidPlanId, BillingInterval[]>;

type Me = Pick<MeResponse, "user" | "billing">;

// usePlanViewer (pricing-plans.tsx): the account's plan once it is known; the trial as the account sees it.
export function viewerOf(me: Me | null): { viewer: PlanViewer | null; trial: boolean | null } {
  const user = me?.user ?? null;
  if (!me || !user) return { viewer: null, trial: me ? me.billing.trial === true : null };
  return {
    viewer: {
      plan: user.plan,
      interval: user.planInterval,
      trialEndsAt: user.trialEndsAt ?? null,
      cancelScheduled: me.billing.cancelScheduled === true,
    },
    trial: me.billing.trial === true,
  };
}

type PlansView = {
  intervals: BillingInterval[];
  // Cards in the order they stand, each with its classes and its two changing rows as HTML.
  cards: { plan: PlanId; className: string; head: string; price: string }[];
  closing: { href: string; label: string } | null;
};

// Everything the page shows that depends on the period picked and the visitor, as pricing-plans.tsx and
// closing-panel.tsx work it out. planCards reads only these words of the plan messages (plan-ctas.ts).
export function plansView({
  words,
  locale,
  offer,
  trialOnSale,
  picked,
  me,
}: {
  words: PricingWords;
  locale: Locale;
  offer: Offer;
  trialOnSale: boolean;
  picked: BillingInterval;
  me: Me | null;
}): PlansView {
  const t = words as unknown as PlanMessages;
  const format = formatFor(locale);
  const { viewer, trial } = viewerOf(me);
  // plansOnSale (plan-features.ts), without that module's feature words.
  const plans = PLAN_ORDER.filter((plan) => plan === "free" || offer[plan].length > 0);
  const { cards, intervals, first } = planCards({
    t,
    format,
    plans,
    offer,
    picked,
    trial: trial ?? trialOnSale,
    viewer,
  });
  const ordered: PlanCardState[] = first
    ? [
        ...cards.filter((card) => card.plan === first),
        ...cards.filter((card) => card.plan !== first),
      ]
    : cards;
  return {
    intervals,
    cards: ordered.map((card) => ({
      plan: card.plan,
      className: cardClass(card, first !== null),
      head: CardHead({ card }).value,
      price: CardPrice({
        card,
        price: priceOf(t, format, card.plan, card.interval),
        labels: t.plans,
      }).value,
    })),
    closing: closingCta({ t, format, offer, trial: trial ?? trialOnSale, viewer }),
  };
}

function hasSessionHint(): boolean {
  return document.cookie.split("; ").some((entry) => entry.startsWith(`${SESSION_HINT_COOKIE}=`));
}

// As use-me.ts does with its answer: signed out drops the hint, so the next page doesn't ask again.
function clearSessionHint(): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_HINT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(path, { credentials: "same-origin", cache: "no-store" });
    const body = (await res.json()) as { ok?: unknown };
    return res.ok && body.ok === true ? (body as T) : null;
  } catch {
    return null;
  }
}

function start(root: HTMLElement): void {
  const words = __PRICING_WORDS__;
  const locale = (document.documentElement.lang || "en") as Locale;
  const offer = JSON.parse(root.dataset.o ?? "{}") as Offer;
  const trialOnSale = root.dataset.t === "1";
  const grid = root.querySelector<HTMLElement>(".yg");
  const fieldset = root.querySelector("fieldset");
  const closing = document.getElementById("yj");
  let picked: BillingInterval = "month";
  let me: Me | null = null;

  const draw = () => {
    const view = plansView({ words, locale, offer, trialOnSale, picked, me });
    if (fieldset) {
      fieldset.hidden = view.intervals.length < 2;
      for (const input of fieldset.querySelectorAll<HTMLInputElement>("input")) {
        const label = input.closest("label");
        if (label) label.hidden = !view.intervals.includes(input.value as BillingInterval);
      }
    }
    for (const card of view.cards) {
      const element = grid?.querySelector<HTMLElement>(`[data-p="${card.plan}"]`);
      if (!element || !grid) continue;
      element.className = card.className;
      // The card's rows: name and badge, summary, price block, features.
      const [head, , price] = element.children;
      if (head) head.outerHTML = card.head;
      if (price) price.outerHTML = card.price;
      grid.append(element);
    }
    if (closing) {
      closing.hidden = view.closing === null;
      const link = closing.querySelector<HTMLAnchorElement>("a");
      if (link && view.closing) {
        link.href = view.closing.href;
        link.textContent = view.closing.label;
      }
    }
  };

  fieldset?.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    picked = input.value as BillingInterval;
    draw();
  });

  if (hasSessionHint()) {
    void getJson<MeResponse>("/api/me").then((answer) => {
      if (!answer) return;
      if (!answer.user) clearSessionHint();
      me = answer;
      draw();
    });
  }

  const code =
    parsePromoCode(new URLSearchParams(location.search).get(PROMO_PARAM)) ??
    promoCodeFromCookies(document.cookie);
  const note = document.getElementById("yp");
  if (code && note) {
    void getJson<PromoResponse>(`/api/billing/promo?code=${encodeURIComponent(code)}`).then(
      (answer) => {
        if (!answer?.promo) return;
        note.textContent = promoLine(words.promo, formatFor(locale), answer.promo);
        note.hidden = false;
      },
    );
  }
}

if (typeof document !== "undefined") {
  const root = document.getElementById("yl");
  if (root) start(root);
}
