import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { boardPageHtml } from "@/i18n/messages-testing";
import { resetEnvForTests } from "@/lib/env";
import PricingPage from "../(site)/pricing/page";
import TermsPage from "./terms/page";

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

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([.,:;])/g, "$1");

function creditOn(on: boolean) {
  vi.stubEnv("DODO_TOPUP_PRODUCT_ID", on ? "pdt_TopupCredit00000001" : "");
  resetEnvForTests();
}

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("credit copy on the public pages", () => {
  it("says nothing about credit while it isn't on sale", async () => {
    creditOn(false);
    const terms = text(renderToStaticMarkup(await TermsPage()));
    const pricing = text(await boardPageHtml(PricingPage()));
    for (const body of [terms, pricing]) expect(body).not.toMatch(/prepaid credit|add credit/i);
  });

  it("spells out credit in the terms once it is", async () => {
    creditOn(true);
    const terms = text(renderToStaticMarkup(await TermsPage()));
    expect(terms).toContain(
      "A paid Pro plan past any trial can add prepaid credit, from $5 to $100 at a time in whole dollars, plus any taxes.",
    );
    expect(terms).toContain(
      "only once a month's allowance for that help, or the AI budget, runs out, at the prices shown at the time it's used.",
    );
    expect(terms).toContain("Credit is prepaid and isn't refundable once used.");
    expect(terms).toContain("is removed when your account is deleted.");
  });
});
