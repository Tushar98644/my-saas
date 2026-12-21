import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import en from "@/i18n/messages/en/promo";
import type { PromoOffer } from "@/features/billing/lib/promo-code";
import { promoLine } from "./promo-line";

const EN = formatFor("en");

const offer = (overrides: Partial<PromoOffer> = {}): PromoOffer => ({
  code: "PRODUCTHUNT",
  off: { kind: "percent", percent: 50, capCents: null },
  cycles: 3,
  interval: "month",
  plans: [{ plan: "pro", interval: null }],
  trial: null,
  expiresAt: null,
  customers: "any",
  ...overrides,
});

describe("promoLine", () => {
  it("says the saving, the plan, how long and when it ends, all from the offer", () => {
    expect(promoLine(en, EN, offer({ expiresAt: "2026-12-12T23:59:00.000Z" }))).toBe(
      "Code PRODUCTHUNT: 50% off Pro for your first 3 months. Ends Dec 12, 2026.",
    );
  });

  it("adds no expiry, cap or audience Dodo didn't set", () => {
    expect(promoLine(en, EN, offer())).toBe(
      "Code PRODUCTHUNT: 50% off Pro for your first 3 months.",
    );
  });

  it("words one period, longer periods, mixed periods and a code with no end", () => {
    expect(promoLine(en, EN, offer({ cycles: 1 }))).toContain("for your first month.");
    expect(promoLine(en, EN, offer({ cycles: 2, interval: "3month" }))).toContain(
      "for your first 2 billing periods.",
    );
    expect(promoLine(en, EN, offer({ interval: null }))).toContain(
      "for your first 3 billing periods.",
    );
    expect(promoLine(en, EN, offer({ cycles: null }))).toContain("off Pro on every payment.");
  });

  it("lists every plan the code covers and puts a flat saving in dollars", () => {
    const line = promoLine(
      en,
      EN,
      offer({
        plans: [
          { plan: "pro", interval: "month" },
          { plan: "pro", interval: "3month" },
        ],
        off: { kind: "amount", cents: 500 },
      }),
    );
    expect(line).toBe(
      "Code PRODUCTHUNT: $5 off Pro monthly and Pro, 3 months for your first 3 months.",
    );
    expect(promoLine(en, EN, offer({ off: { kind: "amount", cents: 250 } }))).toContain(
      "$2.50 off",
    );
  });

  it("names a cap, who may use it, and a trial it doesn't apply to", () => {
    const line = promoLine(
      en,
      EN,
      offer({
        off: { kind: "percent", percent: 25, capCents: 1000 },
        customers: "new",
        trial: "excluded",
      }),
    );
    expect(line).toBe(
      "Code PRODUCTHUNT: 25% off Pro for your first 3 months. At most $10 off each payment. For new customers. Not with the $1 trial.",
    );
    expect(promoLine(en, EN, offer({ customers: "existing" }))).toContain(
      "For existing customers.",
    );
    expect(promoLine(en, EN, offer({ trial: null }))).not.toContain("trial");
  });

  it("names the billing period a plan is limited to, even on a code with no end", () => {
    const longer = offer({
      cycles: null,
      interval: "3month",
      plans: [{ plan: "pro", interval: "3month" }],
    });
    expect(promoLine(en, EN, longer)).toBe(
      "Code PRODUCTHUNT: 50% off Pro, 3 months on every payment.",
    );
    const mixed = offer({
      interval: null,
      plans: [
        { plan: "pro", interval: "week" },
        { plan: "pro", interval: "month" },
      ],
    });
    expect(promoLine(en, EN, mixed)).toBe(
      "Code PRODUCTHUNT: 50% off Pro, 1 week and Pro monthly for your first 3 billing periods.",
    );
  });

  it("says when the code comes only with the trial", () => {
    expect(promoLine(en, EN, offer({ trial: "only" }))).toBe(
      "Code PRODUCTHUNT: 50% off Pro for your first 3 months. Pro only with the $1 trial.",
    );
    const monthly = offer({ trial: "only", plans: [{ plan: "pro", interval: "month" }] });
    expect(promoLine(en, EN, monthly)).toContain(
      "off Pro monthly for your first 3 months. Pro monthly only with the $1 trial.",
    );
  });

  it("formats the numbers and date for the page's language", async () => {
    const de = await loadMessages("de", "promo");
    const line = promoLine(de, formatFor("de"), offer({ expiresAt: "2026-12-12T23:59:00.000Z" }));
    expect(line).toMatch(
      /^Rabattcode PRODUCTHUNT: 50\s%\sRabatt auf Pro für deine ersten 3 Monate\./,
    );
    expect(line).toContain("Endet am 12. Dez. 2026.");
  });
});
