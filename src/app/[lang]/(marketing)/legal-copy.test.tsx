import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PLANS, PRO_TRIAL, RESUME_LIMITS, type Feature } from "@/config/plans";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import { boardPageHtml } from "@/i18n/messages-testing";
import { MERCHANT } from "@/components/marketing/merchant";
import PricingPage from "../(site)/pricing/page";
import AcceptableUsePage from "./acceptable-use/page";
import { billingFaq } from "@/components/marketing/billing-faq";
import PrivacyPage from "./privacy/page";
import RefundsPage, { generateMetadata as refundsMetadataOf } from "./refunds/page";
import TermsPage from "./terms/page";
import { trialSwitch } from "@/features/billing/lib/intervals";

// Pinned to the pages as they were with the $1 trial on sale.
beforeEach(() => {
  trialSwitch.on = true;
});
afterEach(() => {
  trialSwitch.on = false;
});

vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return {
    EB_Garamond: font(),
    Geist: font(),
    Geist_Mono: font(),
    Inter: font(),
    Newsreader: font(),
  };
});

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/pricing",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

const DISCLOSURE =
  "Our order process is conducted by our online reseller Dodo Payments, the merchant of record for all our orders. Dodo Payments handles payment, receipts, sales tax or VAT, refunds and billing support.";
const BUYER_TERMS = "https://dodopayments.com/legal/buyer-terms";
const DODO_PRIVACY = "https://dodopayments.com/legal/privacy-policy";
const BUYER_HELP = "https://dodopayments.com/support/why-has-dodo-payments-charged-me";
const NO_REFUND_WORDING =
  /no refunds|all sales are final|aren't refunded|non-refundable|money-back/i;
const OLD_PROVIDERS = /paddle|creem/i;

const decode = (html: string) =>
  html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
const text = (html: string) =>
  decode(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;])/g, "$1");
// Quoted as React prints them, or bare as the lean pages do where a value needs no quotes.
const hrefs = (html: string) =>
  [...html.matchAll(/href=(?:"([^"]+)"|([^\s">]+))/g)].map((match) =>
    decode(match[1] ?? match[2]!),
  );

// The trial's lines show only while it is on sale.
trialSwitch.on = true;
const terms = renderToStaticMarkup(await TermsPage());
const refunds = renderToStaticMarkup(await RefundsPage());
const privacy = renderToStaticMarkup(await PrivacyPage());
const acceptableUse = renderToStaticMarkup(await AcceptableUsePage());
const refundsMetadata = await refundsMetadataOf();
trialSwitch.on = false;
const pricingHtml = () => boardPageHtml(PricingPage());
// The billing questions as llms-full.txt answers them for AI apps.
const billingHtml = () =>
  renderToStaticMarkup(
    <>
      {billingFaq(englishMessages().pricing, formatFor("en"), (path) => path).map((item) => (
        <div key={item.question}>
          {item.question} {item.answer}
        </div>
      ))}
    </>,
  );

const trialFee = `$${PRO_TRIAL.priceUsd}`;

describe("the merchant of record", () => {
  it("is Dodo Payments, with the draft disclosure and its buyer pages", () => {
    expect(MERCHANT.name).toBe("Dodo Payments");
    expect(MERCHANT.disclosure).toBe(DISCLOSURE);
    expect(MERCHANT.buyerTermsUrl).toBe(BUYER_TERMS);
    expect(MERCHANT.privacyUrl).toBe(DODO_PRIVACY);
    expect(MERCHANT.buyerHelpUrl).toBe(BUYER_HELP);
  });
});

describe("legal pages under Dodo Payments", () => {
  it("never name an old payment provider, in text or links", async () => {
    const pages = [terms, refunds, privacy, acceptableUse, await pricingHtml(), billingHtml()];
    for (const html of pages) {
      expect(text(html)).not.toMatch(OLD_PROVIDERS);
      expect(hrefs(html).join(" ")).not.toMatch(OLD_PROVIDERS);
    }
    expect(String(refundsMetadata.description)).not.toMatch(OLD_PROVIDERS);
  });

  it("terms, refunds and privacy carry the merchant-of-record disclosure", () => {
    for (const html of [terms, refunds, privacy]) expect(text(html)).toContain(DISCLOSURE);
  });

  it("terms name Otto Sensei as the seller and send refunds to Dodo's buyer terms", () => {
    const body = text(terms);
    expect(body).toContain("Otto Sensei is the business that runs this site and sells its plans");
    expect(body).toContain("Its buyer terms also apply to the purchase.");
    expect(body).toContain("Refund requests are handled by Dodo Payments under its buyer terms.");
    expect(hrefs(terms)).toContain(BUYER_TERMS);
    expect(hrefs(terms)).toContain("/refunds");
  });

  it("terms keep the USD price plus tax and the paid trial", () => {
    const body = text(terms);
    expect(body).toContain("Prices are in US dollars, plus any taxes where you live.");
    expect(body).toContain(
      `New accounts can have a ${PRO_TRIAL.days}-day Pro trial for ${trialFee}, once per person.`,
    );
    expect(body).toContain(`the ${trialFee} (plus any taxes) is charged when the trial starts`);
  });

  it("terms keep cancel anytime, with the plan kept to the end of the paid period", () => {
    expect(text(terms)).toContain("Cancel anytime from your account page");
    expect(text(terms)).toContain("you keep it until the end of the period you paid for");
  });

  it("terms keep a plan on the length it has, never money paid back", () => {
    const body = text(terms);
    expect(body).toContain(
      "A plan can't change length partway through: to pay for another length, cancel and pick it once your current period ends.",
    );
    expect(body).not.toMatch(/\bMax\b|yearly/);
    expect(body).not.toMatch(/moving down|into credit|refunded|get back the difference/i);
  });

  it("terms say a failed payment keeps the plan a few days, then moves to Free until the card is fixed", () => {
    const body = text(terms);
    expect(body).toContain(
      "If a payment fails when your plan renews or your trial ends, you keep the plan for a few days while the payment is tried again.",
    );
    expect(body).toContain(
      "If it still fails, your account moves to Free until you update your card from your account page and the payment goes through.",
    );
  });

  it("the refund page defers to Dodo's buyer terms and promises nothing of its own", () => {
    const body = text(refunds);
    expect(body).toContain("Refund requests are handled by Dodo Payments under its buyer terms.");
    expect(hrefs(refunds)).toContain(BUYER_TERMS);
    expect(hrefs(refunds)).toContain(BUYER_HELP);
    expect(body).toContain("emails you a receipt with a link to download your invoice");
    expect(body).not.toMatch(NO_REFUND_WORDING);
    expect(body).not.toMatch(/guarantee|within \d+ days|\d+-day (refund|money)/i);
    expect(String(refundsMetadata.description)).not.toMatch(NO_REFUND_WORDING);
    expect(String(refundsMetadata.description)).toContain(
      "handled by Dodo Payments, our merchant of record, under its buyer terms",
    );
  });

  it("the refund page keeps cancelling, the trial and account deletion as they were", () => {
    const body = text(refunds);
    expect(body).toContain("You keep your plan until the end of the period you've paid for");
    expect(body).toContain("Cancel before the trial ends and you won't pay anything");
    expect(body).toContain("Deleting your account cancels your paid plan right away");
    expect(body).toContain("rather than at the end of the period you've paid for");
  });

  it("the refund page names no plan but Pro", () => {
    expect(text(refunds)).not.toMatch(/\bMax\b|yearly/);
  });

  it("privacy lists Dodo Payments as the payment processor and says what flows each way", () => {
    const body = text(privacy);
    expect(body).toContain("Dodo Payments processes payments as our merchant of record");
    expect(body).toContain("the subscription details Dodo Payments sends us");
    expect(body).toContain("What we send Dodo Payments:");
    expect(body).toContain("we also look up that email at Dodo Payments");
    expect(body).toContain("What Dodo Payments sends us:");
    expect(body).toContain("collects your payment details and billing address");
    expect(body).toContain("the card's network and last four digits");
    expect(body).toContain("we don't store any of these");
    expect(body).toContain("Dodo Payments never sends us your full card number.");
    expect(hrefs(privacy)).toContain(DODO_PRIVACY);
  });

  it("privacy says checkout and its cookies live on Dodo's site, not ours", () => {
    const body = text(privacy);
    expect(body).toContain("Checkout happens on the Dodo Payments site, not ours.");
    expect(body).toContain(
      "The Dodo Payments checkout runs on its own site, which may set its own cookies there",
    );
    expect(body).toContain("Our site sets no payment cookies.");
    expect(body).not.toMatch(/Payments's/);
  });

  it("privacy keeps the account deletion promise and the notice before changes", () => {
    const body = text(privacy);
    expect(body).toContain(
      "Deleting your account cancels your paid plan or trial right away, and you won't be charged again.",
    );
    expect(body).toContain("we'll email signed-in users before it takes effect");
  });
});

const shortVersion = (html: string) => {
  const start = html.indexOf('id="short-version"');
  return start === -1 ? null : html.slice(start, html.indexOf("</section>", start));
};
const bullets = (html: string) => html.match(/<li/g)?.length ?? 0;

describe("legal pages you can scan", () => {
  it("open terms and privacy with a short version of 3 to 5 facts", () => {
    for (const html of [terms, privacy]) {
      const summary = shortVersion(html);
      expect(summary).not.toBeNull();
      expect(bullets(summary!)).toBeGreaterThanOrEqual(3);
      expect(bullets(summary!)).toBeLessThanOrEqual(5);
    }
    expect(text(shortVersion(terms)!)).toContain(
      "Your resumes and anything you write or upload stay yours.",
    );
    expect(text(shortVersion(privacy)!)).toContain(
      "We don't sell your data or share it for advertising",
    );
  });

  it("give every section an anchor that the contents link to", () => {
    for (const html of [terms, privacy, refunds, acceptableUse]) {
      const ids = [...html.matchAll(/<h2 id="([^"]+)"/g)].map((match) => match[1]);
      const links = new Set([...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]));
      expect(ids.length).toBeGreaterThan(3);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(links).toContain(id);
    }
    expect(terms).toContain('id="plans-and-their-limits"');
    expect(privacy).toContain('id="what-we-collect"');
  });

  it("show Free beside Pro and the trial in the limits table", () => {
    const head = text(terms.slice(terms.indexOf("<thead"), terms.indexOf("</thead>"))).trim();
    expect(head).toBe("Each month Free Pro Pro trial, in total");
    // The trial header may break only after its comma, so it never takes 3 lines.
    expect(terms).toContain("Pro\u00a0trial, in\u00a0total");
    const row = (label: string) => {
      const at = terms.indexOf(`>${label}</th>`);
      return text(terms.slice(at + 1, terms.indexOf("</tr>", at))).trim();
    };
    const limits = (feature: Feature) =>
      [PLANS.free, PLANS.pro, PRO_TRIAL]
        .map((plan): number => plan.limits[feature])
        .map((value) => (value > 0 ? value.toLocaleString("en-US") : "– None"))
        .join(" ");
    expect(row("Line fixes")).toBe(`Line fixes ${limits("fix")}`);
    expect(row("Tailored versions")).toBe(`Tailored versions ${limits("tailor")}`);
    expect(row("Line fixes")).not.toContain("– None");
    expect(row("Build with Otto drafts")).toContain("– None");
  });

  it("list what each plan includes as bullets, not one long paragraph", () => {
    const plans = terms.slice(
      terms.indexOf('id="plans-and-their-limits"'),
      terms.indexOf('id="payments-and-cancelling"'),
    );
    const body = text(plans);
    expect(body).toContain(
      `(summary help counts as one) and ${PLANS.free.limits.tailor} tailored versions a month with Otto, ${RESUME_LIMITS.free} resume plus your tailored versions, the Classic and Compact formats`,
    );
    expect(body).toContain(
      "Pro and the trial keep up to 25 resumes and track up to 1,000 applications. Tailored versions count as resumes.",
    );
    expect(body).toContain(
      "You can still open, edit and download it, but you can't add more past Free's limits until you upgrade again.",
    );
    expect(body).not.toMatch(/share links|GitHub|smaller plan|links you shared/i);
    expect(body).not.toMatch(/tracking more than one|every application/);
    expect(body).toContain("and up to 1,000 tracked applications with follow-up reminders.");
    expect(body).toContain(
      "Free: line fixes and tailored versions reset at the start of each calendar month (UTC).",
    );
    expect(bullets(plans)).toBeGreaterThanOrEqual(8);
  });
});

describe("the refund page", () => {
  it("says how the charge shows on a card statement before anything else, as the billing questions do", async () => {
    const statement =
      "your card statement shows the charge under their name, starting with DODOPAY.";
    expect(text(refunds)).toContain(`Dodo Payments is our merchant of record, and ${statement}`);
    expect(text(billingHtml())).toContain(statement);
    expect(refunds.indexOf("your card statement shows")).toBeLessThan(
      refunds.indexOf('id="short-version"'),
    );
  });

  it("puts a 3-point short version and Manage billing above the merchant disclosure", () => {
    const summary = shortVersion(refunds);
    expect(summary).not.toBeNull();
    expect(bullets(summary!)).toBe(3);
    const body = text(summary!);
    expect(body).toContain("Cancel anytime from your account page.");
    expect(body).toContain(`The ${PRO_TRIAL.days}-day Pro trial costs ${trialFee}`);
    expect(body).toContain(
      "To ask for a refund, contact Dodo Payments through its buyer help page",
    );
    expect(hrefs(summary!)).toContain(BUYER_HELP);
    expect(hrefs(summary!)).toContain("/account#plan");
    expect(body).toContain("Manage billing");
    expect(refunds.indexOf("Manage billing")).toBeLessThan(refunds.indexOf(DISCLOSURE));
  });
});

describe("the billing questions", () => {
  it("name Dodo Payments as the merchant of record, with the statement name", () => {
    const body = text(billingHtml());
    expect(body).toContain("Who handles payments? Dodo Payments, our merchant of record.");
    expect(body).toContain(
      "your card statement shows the charge under their name, starting with DODOPAY.",
    );
    expect(body).toContain("We never see your full card number.");
  });

  it("send refunds to Dodo's buyer terms, without a no", () => {
    const html = billingHtml();
    const body = text(html);
    expect(body).toContain(
      "Can I get a refund? Refund requests are handled by Dodo Payments, our merchant of record, under its buyer terms.",
    );
    expect(hrefs(html)).toContain(BUYER_TERMS);
    expect(body).not.toMatch(NO_REFUND_WORDING);
    expect(body).not.toContain("Can I get a refund? No");
  });

  it("keep a plan on the length it has until it ends, never money back", () => {
    const body = text(billingHtml());
    expect(body).toContain(
      "Can I change how often I pay? Not partway through a period. Cancel from your account page and you keep Pro until the end of the period you paid for.",
    );
    expect(body).not.toMatch(/\bMax\b|yearly/);
    expect(body).not.toMatch(/moving down|into credit|get back the difference|refunded/i);
  });

  it("give each plan's resumes and tracked applications", () => {
    const body = text(billingHtml());
    expect(body).toContain(
      "Resumes: 1 on Free, plus your tailored versions; 25 on Pro and the trial, tailored versions counted. Tracked applications: 1,000 on Free, 1,000 on Pro and the trial.",
    );
    expect(body).toContain("up to 25 resumes, Word downloads");
    expect(body).toContain("Word downloads and the work-rights check");
    expect(body).not.toMatch(
      /tracking every application|every one\b|unlimited (resumes|applications)/i,
    );
  });

  it("say what the trial costs and when it is charged", () => {
    const body = text(billingHtml());
    expect(body).toContain(`pay ${trialFee} (plus any tax) when the trial starts`);
  });
});

describe("the pricing page", () => {
  it("names who takes the payment, the tax and how to cancel, with no refund promise of its own", async () => {
    const body = text(await pricingHtml());
    expect(body).toContain("Who handles payments? Dodo Payments, our merchant of record.");
    expect(body).toContain("sales tax or VAT may be added at checkout. Prices are in US dollars");
    expect(body).toContain("How do I cancel? From your account page, anytime.");
    expect(body).toContain(
      "Not partway through a period. Cancel from your account page and you keep Pro until the end of the period you paid for",
    );
    expect(body).not.toMatch(NO_REFUND_WORDING);
    expect(body).not.toMatch(/\bMax\b|yearly|unlimited/i);
  });
});
