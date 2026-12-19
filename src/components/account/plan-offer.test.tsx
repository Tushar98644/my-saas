import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PRICES_USD, type BillingInterval, type PlanId } from "@/config/plans";
import { perMonth, threeMonthSavingsUsd } from "@/lib/billing/prices";
import { PlanOffer } from "./plan-offer";
import { upgradeOffer, type Offer } from "./upgrade-offer";

const ALL: Offer = { pro: ["2week", "month", "3month"] };
const usd = (amount: number) => `$${amount}`;

function render(
  current: PlanId,
  picked: BillingInterval,
  {
    offer = ALL,
    trial = false,
    buy = true,
    onTrial = false,
  }: { offer?: Offer; trial?: boolean; buy?: boolean; onTrial?: boolean } = {},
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
    />,
  );
  return { html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") };
}

describe("PlanOffer", () => {
  it("shows Free the Pro card for the picked option, with the trial on monthly", () => {
    const { text, html } = render("free", "month", { trial: true });
    expect(text).toContain("$1 for 7 days");
    expect(text).toContain("Try Pro for $1 for 7 days");
    expect(text).toContain(`Then ${usd(PRICES_USD.pro.month)} a month.`);
    expect(text).not.toMatch(/free for|try pro free|Max|year/i);
    expect(text).toContain("What Pro gives you");
    expect(text).toContain("Fill with Otto fills in application forms");
    expect(text).toContain("The apply link on every job");
    expect(html.match(/data-autofocus/g)).toHaveLength(1);
  });

  it("follows the picked billing option: 3 months shows its saving and monthly cost, no trial", () => {
    const { text } = render("free", "3month", { trial: true });
    expect(text).toContain(`${usd(PRICES_USD.pro["3month"])} /3 months`);
    expect(text).toContain(`Save ${usd(threeMonthSavingsUsd("pro"))}`);
    expect(text).toContain(`About ${perMonth("pro")} a month.`);
    expect(text).not.toContain("Try Pro for");
    expect(text).toContain("Upgrade to Pro");
    expect(text).not.toMatch(/weekly|\/week|a week|Max|year/i);

    const twoWeeks = render("free", "2week").text;
    expect(twoWeeks).toContain(`${usd(PRICES_USD.pro["2week"])} /2 weeks`);
    expect(twoWeeks).not.toContain("Save");
  });

  it("offers Pro nothing more to buy", () => {
    expect(render("pro", "month").text).not.toMatch(/Upgrade to|Max/);
    expect(render("pro", "month", { onTrial: true }).text).not.toMatch(/Upgrade to|Max/);
  });

  it("lists only billing options on sale", () => {
    const { text } = render("free", "3month", { offer: { pro: ["month", "3month"] } });
    expect(text).toContain("1 month");
    expect(text).toContain("3 months");
    expect(text).not.toContain("2 weeks");

    expect(render("free", "month", { offer: { pro: ["month"] } }).text).not.toContain(
      "How often to pay",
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
