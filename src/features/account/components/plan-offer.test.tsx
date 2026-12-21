import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PLANS, PRICES_USD, type BillingInterval, type Feature, type PlanId } from "@/config/plans";
import { perWeekUsd, threeMonthSavingsUsd } from "@/features/billing/lib/prices";
import { PlanOffer } from "./plan-offer";
import { upgradeOffer, type Offer } from "./upgrade-offer";

const ALL: Offer = { pro: ["week", "month", "3month"] };
const usd = (amount: number) => `$${amount}`;

function render(
  current: PlanId,
  picked: BillingInterval,
  {
    offer = ALL,
    trial = false,
    buy = true,
    onTrial = false,
    feature,
  }: {
    offer?: Offer;
    trial?: boolean;
    buy?: boolean;
    onTrial?: boolean;
    feature?: Feature;
  } = {},
) {
  const { cards, intervals, interval } = upgradeOffer({ current, offer, picked, trial, onTrial });
  const html = renderToStaticMarkup(
    <PlanOffer
      cards={cards}
      intervals={intervals}
      interval={interval}
      onIntervalChange={() => {}}
      onChoose={buy ? () => {} : undefined}
      focusPlan={cards.find((card) => !card.current)?.plan}
      feature={feature}
    />,
  );
  return { html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
}

describe("PlanOffer", () => {
  it("shows Free what Pro gives and the trial on monthly", () => {
    const { text, html } = render("free", "month", { trial: true });
    expect(text).toContain("Try Pro for $1 for 7 days");
    expect(text).toContain(`Then ${usd(PRICES_USD.pro.month)} a month.`);
    expect(text).not.toMatch(/free for|try pro free|Max|year/i);
    expect(text).toContain("What Pro gives you");
    expect(text).toContain("Fill with Otto fills in application forms");
    expect(text).toContain("The apply link on every job");
    expect(html.match(/data-autofocus/g)).toHaveLength(1);
  });

  it("shows every length with its price and what it comes to a week, and no trial past monthly", () => {
    const { text, html } = render("free", "3month", { trial: true });
    for (const interval of ["week", "month", "3month"] as const) {
      expect(text).toContain(usd(PRICES_USD.pro[interval]));
      expect(text).toContain(`About ${usd(perWeekUsd("pro", interval))} a week`);
    }
    expect(text).toContain(`Save ${usd(threeMonthSavingsUsd("pro"))}`);
    expect(text).toContain("Suggested");
    expect(html).toMatch(/<input[^>]*checked=""[^>]*value="3month"|value="3month"[^>]*checked=""/);
    expect(text).toContain("Upgrade to Pro");
    expect(text).not.toMatch(/Try Pro for|Max|year/i);
  });

  it("leads with the monthly number of what the person was doing", () => {
    const { text } = render("free", "month", { feature: "fix" });
    expect(text).toContain(`${PLANS.pro.limits.fix} line fixes a month`);
    expect(render("free", "month", { trial: true, feature: "fix" }).text).toContain(
      "50 line fixes during the trial",
    );
  });

  it("offers Pro nothing more to buy", () => {
    expect(render("pro", "month").text).not.toMatch(/Upgrade to|Max/);
    expect(render("pro", "month", { onTrial: true }).text).not.toMatch(/Upgrade to|Max/);
  });

  it("lists only billing options on sale", () => {
    const { text } = render("free", "3month", { offer: { pro: ["month", "3month"] } });
    expect(text).toContain("1 month");
    expect(text).toContain("3 months");
    expect(text).not.toContain("1 week");

    expect(render("free", "month", { offer: { pro: ["month"] } }).text).not.toContain(
      "How long do you need it?",
    );
  });

  it("stays short: no fine print under the plans", () => {
    const { text } = render("free", "month");
    expect(text).not.toContain("Limits reset");
    expect(text).not.toContain("1st");
  });

  it("has no buttons while payments are off", () => {
    const { html } = render("free", "month", { buy: false });
    expect(html).not.toContain("<button");
  });
});
