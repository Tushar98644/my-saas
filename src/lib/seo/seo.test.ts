import { describe, expect, it } from "vitest";
import { BRAND, BRAND_PROFILES } from "@/config/brand";
import { PRICES_USD } from "@/config/plans";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { createElement, Fragment } from "react";
import {
  browserExtensionJsonLd,
  faqJsonLd,
  freeToolJsonLd,
  jsonLdScript,
  organizationProfiles,
  softwareJsonLd,
  websiteJsonLd,
} from "./json-ld";
import { nodeText } from "./node-text";
import { absoluteUrl } from "./urls";

const BASE = "https://www.ottosensei.com";
const LINE_SEPARATOR = String.fromCharCode(0x2028);

describe("absoluteUrl", () => {
  it("writes the home page as the bare origin, the way Next writes its canonical tag", () => {
    expect(absoluteUrl("/", BASE)).toBe("https://www.ottosensei.com");
    expect(absoluteUrl("", BASE)).toBe("https://www.ottosensei.com");
  });

  it("joins other paths with exactly one slash and never adds a trailing one", () => {
    expect(absoluteUrl("/pricing", BASE)).toBe("https://www.ottosensei.com/pricing");
    expect(absoluteUrl("p/maya-chen", BASE)).toBe("https://www.ottosensei.com/p/maya-chen");
  });
});

describe("jsonLdScript", () => {
  it("can't be closed early by a value, and reads back as the same data", () => {
    const data = {
      name: `</script><script>alert(1)</script> <!-- & ${LINE_SEPARATOR} >`,
      nested: { list: ["</SCRIPT>"] },
    };
    const script = jsonLdScript(data);
    expect(script).not.toMatch(/<\/script/i);
    expect(script).not.toMatch(/[<>&]/);
    expect(script).not.toContain(LINE_SEPARATOR);
    expect(JSON.parse(script)).toEqual(data);
  });
});

describe("websiteJsonLd", () => {
  it("names the site and its publisher on the www origin", () => {
    const data = websiteJsonLd(BASE);
    expect(data["@context"]).toBe("https://schema.org");
    const [site, organization] = data["@graph"] as Record<string, unknown>[];
    expect(site).toMatchObject({
      "@type": "WebSite",
      name: BRAND.name,
      url: BASE,
      publisher: { "@id": `${BASE}/#organization` },
    });
    expect(organization).toMatchObject({
      "@type": "Organization",
      "@id": `${BASE}/#organization`,
      name: BRAND.name,
      url: BASE,
      logo: { "@type": "ImageObject", url: `${BASE}/apple-icon`, width: 180, height: 180 },
      email: BRAND.supportEmail,
    });
  });

  it("names only its own profiles: the LinkedIn company page and the Chrome Web Store listing", () => {
    const [, organization] = websiteJsonLd(BASE)["@graph"] as Record<string, unknown>[];
    expect(organization?.sameAs).toEqual([
      "https://www.linkedin.com/company/ottosensei",
      ...(CHROME_STORE_URL ? [CHROME_STORE_URL] : []),
    ]);
    expect(organizationProfiles()).toEqual(BRAND_PROFILES.concat(CHROME_STORE_URL ?? []));
    for (const url of organizationProfiles()) expect(url).toMatch(/^https:\/\/[^/]+\.\w+\//);
  });
});

describe("browserExtensionJsonLd", () => {
  const extension = {
    name: "Otto for Chrome",
    description: "Checks job posts. Fill with Otto comes with Pro.",
    installUrl: "https://chromewebstore.google.com/detail/otto/abc",
    path: "/free-tools",
  };

  it("files the extension as a free Chrome browser app, installed from its store page", () => {
    expect(browserExtensionJsonLd(extension, BASE)).toEqual({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${BASE}/free-tools#chrome-extension`,
      name: "Otto for Chrome",
      description: extension.description,
      applicationCategory: "BrowserApplication",
      operatingSystem: "Chrome",
      installUrl: extension.installUrl,
      url: extension.installUrl,
      inLanguage: "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: extension.installUrl },
      publisher: { "@id": `${BASE}/#organization` },
    });
  });

  it("claims no rating or review", () => {
    const data = browserExtensionJsonLd(extension, BASE, "de");
    expect(data.inLanguage).toBe("de");
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data).not.toHaveProperty("review");
  });
});

describe("faqJsonLd", () => {
  it("stands alone with its own context", () => {
    expect(faqJsonLd([{ question: "Q?", answer: "A." }])).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        { "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } },
      ],
    });
  });
});

describe("freeToolJsonLd", () => {
  it("marks a tool as a free web app on its own page, part of the main app", () => {
    const data = freeToolJsonLd(
      { name: "Check", path: "/job-match", description: "Checks." },
      BASE,
    );
    expect(data).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "@id": `${BASE}/job-match#app`,
      url: `${BASE}/job-match`,
      applicationCategory: "BusinessApplication",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      isPartOf: { "@id": `${BASE}/#software` },
    });
  });
});

describe("nodeText", () => {
  it("reads the words out of JSX, links included, with spaces collapsed", () => {
    const node = createElement(
      Fragment,
      null,
      "Details are in our ",
      createElement("a", { href: "/privacy" }, "privacy policy"),
      ".\n   See ",
      3,
      " pages.",
      null,
      false,
    );
    expect(nodeText(node)).toBe("Details are in our privacy policy. See 3 pages.");
    expect(nodeText("plain")).toBe("plain");
    expect(nodeText(undefined)).toBe("");
  });
});

describe("softwareJsonLd", () => {
  type Offer = { name: string; price: string; priceCurrency: string; url: string };

  it("offers Free and every billing option on sale, priced from PRICES_USD", () => {
    const data = softwareJsonLd({ pro: ["2week", "month", "3month"] }, BASE);
    expect(data).toMatchObject({
      "@type": "WebApplication",
      name: BRAND.name,
      url: BASE,
      operatingSystem: "Web",
    });
    const offers = data.offers as Offer[];
    expect(offers.map((offer) => [offer.name, offer.price])).toEqual([
      ["Free", "0"],
      ["Pro 2 weeks", String(PRICES_USD.pro["2week"])],
      ["Pro 1 month", String(PRICES_USD.pro.month)],
      ["Pro 3 months", String(PRICES_USD.pro["3month"])],
    ]);
    for (const offer of offers) {
      expect(offer.priceCurrency).toBe("USD");
      expect(offer.url).toBe(`${BASE}/pricing`);
    }
    expect(offers[1]).toMatchObject({
      priceSpecification: { billingDuration: "P2W", price: PRICES_USD.pro["2week"] },
    });
    expect(offers[3]).toMatchObject({
      priceSpecification: { billingDuration: "P3M", price: PRICES_USD.pro["3month"] },
    });
  });

  it("leaves out a plan with nothing on sale", () => {
    expect((softwareJsonLd({ pro: ["month"] }, BASE).offers as Offer[]).map((o) => o.name)).toEqual(
      ["Free", "Pro 1 month"],
    );
    const offers = softwareJsonLd({ pro: [] }, BASE).offers as Offer[];
    expect(offers.map((offer) => offer.name)).toEqual(["Free"]);
  });

  it("claims no rating or review", () => {
    const data = softwareJsonLd({ pro: ["month"] }, BASE);
    expect(data).not.toHaveProperty("aggregateRating");
    expect(data).not.toHaveProperty("review");
  });
});
