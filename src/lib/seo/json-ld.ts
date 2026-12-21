import { BRAND, BRAND_PROFILES } from "@/config/brand";
import { PAID_PLANS, PLANS, PRICES_USD, type BillingInterval } from "@/config/plans";
import type { BillingOffer } from "@/features/billing/lib/intervals";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { absoluteUrl } from "./urls";

export type JsonLdData = Record<string, unknown>;

// "</script" ends the tag whatever the JSON says, so tag characters are \u-escaped.
const UNSAFE = /[<>&\u2028\u2029]/g;

export function jsonLdScript(value: JsonLdData): string {
  return JSON.stringify(value).replace(
    UNSAFE,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

const CONTEXT = "https://schema.org";

export function jsonLdGraph(nodes: readonly JsonLdData[]): JsonLdData {
  return { "@context": CONTEXT, "@graph": nodes };
}

export function organizationId(base: string): string {
  return `${absoluteUrl("/", base)}/#organization`;
}

export function websiteId(base: string): string {
  return `${absoluteUrl("/", base)}/#website`;
}

export function softwareId(base: string): string {
  return `${absoluteUrl("/", base)}/#software`;
}

// The app icon route draws a 180px PNG, which Google accepts as a logo where it may not take SVG.
export function logoJsonLd(base: string): JsonLdData {
  return { "@type": "ImageObject", url: absoluteUrl("/apple-icon", base), width: 180, height: 180 };
}

export function shareImageUrl(base: string): string {
  return absoluteUrl("/opengraph-image", base);
}

export function organizationJsonLd(base: string): JsonLdData {
  return {
    "@type": "Organization",
    "@id": organizationId(base),
    name: BRAND.name,
    url: absoluteUrl("/", base),
    logo: logoJsonLd(base),
    email: BRAND.supportEmail,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: BRAND.supportEmail,
    },
    sameAs: organizationProfiles(),
  };
}

// Pages that are Otto Sensei's own: its company profiles and its Chrome Web Store listing.
export function organizationProfiles(): string[] {
  return [...BRAND_PROFILES, ...(CHROME_STORE_URL ? [CHROME_STORE_URL] : [])];
}

// The publisher as articles name it: enough to stand alone, tied to the full node by its @id.
export function publisherJsonLd(base: string): JsonLdData {
  return {
    "@type": "Organization",
    "@id": organizationId(base),
    name: BRAND.name,
    url: absoluteUrl("/", base),
    logo: logoJsonLd(base),
  };
}

// The page's language, the site's description in it and the page's own addresses; English by default.
export type JsonLdLocale = { language: string; description: string; home: string; pricing: string };

export const ENGLISH_JSON_LD: JsonLdLocale = {
  language: "en",
  description: BRAND.description,
  home: "/",
  pricing: "/pricing",
};

// English pages keep the JSON-LD they had; a translated one says its language.
export function inLanguage(node: JsonLdData, language: string = "en"): JsonLdData {
  return language === "en" ? node : { ...node, inLanguage: language };
}

function websiteNode(base: string, page: JsonLdLocale): JsonLdData {
  const home = absoluteUrl("/", base);
  return {
    "@type": "WebSite",
    "@id": websiteId(base),
    name: BRAND.name,
    url: home,
    description: page.description,
    inLanguage: page.language,
    publisher: { "@id": organizationId(base) },
  };
}

export function websiteJsonLd(base: string, page: JsonLdLocale = ENGLISH_JSON_LD): JsonLdData {
  return jsonLdGraph([websiteNode(base, page), organizationJsonLd(base)]);
}

const INTERVALS: Record<BillingInterval, { name: string; duration: string; unit: string }> = {
  week: { name: "1 week", duration: "P1W", unit: "week" },
  month: { name: "1 month", duration: "P1M", unit: "month" },
  "3month": { name: "3 months", duration: "P3M", unit: "3 months" },
};

function softwareNode(offer: BillingOffer, base: string, page: JsonLdLocale): JsonLdData {
  const url = absoluteUrl(page.pricing, base);
  const paid = PAID_PLANS.flatMap((plan) =>
    offer[plan].map((interval) => {
      const price = PRICES_USD[plan][interval];
      const { name, duration, unit } = INTERVALS[interval];
      return {
        "@type": "Offer",
        name: `${PLANS[plan].name} ${name}`,
        price: String(price),
        priceCurrency: "USD",
        url,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price,
          priceCurrency: "USD",
          billingDuration: duration,
          unitText: unit,
        },
      };
    }),
  );
  return {
    "@type": "WebApplication",
    "@id": softwareId(base),
    name: BRAND.name,
    url: absoluteUrl("/", base),
    description: page.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: page.language,
    image: shareImageUrl(base),
    publisher: { "@id": organizationId(base) },
    offers: [
      { "@type": "Offer", name: PLANS.free.name, price: "0", priceCurrency: "USD", url },
      ...paid,
    ],
  };
}

export function softwareJsonLd(
  offer: BillingOffer,
  base: string,
  page: JsonLdLocale = ENGLISH_JSON_LD,
): JsonLdData {
  return { "@context": CONTEXT, ...softwareNode(offer, base, page) };
}

export type FaqEntry = { question: string; answer: string };

// FAQPage earns no rich result for a site like this one (Google shows them for government and health sites only),
// so public pages keep their questions visible and drop this markup. Only the salary amount page still uses it,
// until its lean page replaces it; delete faqNode and faqJsonLd then.
export function faqNode(entries: readonly FaqEntry[]): JsonLdData {
  return {
    "@type": "FAQPage",
    mainEntity: entries.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function faqJsonLd(entries: readonly FaqEntry[], language?: string): JsonLdData {
  return { "@context": CONTEXT, ...inLanguage(faqNode(entries), language) };
}

export type FreeToolInfo = { name: string; path: string; description: string };

export function freeToolJsonLd(tool: FreeToolInfo, base: string, language = "en"): JsonLdData {
  const url = absoluteUrl(tool.path, base);
  return {
    "@context": CONTEXT,
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: tool.name,
    url,
    description: tool.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: language,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url },
    publisher: { "@id": organizationId(base) },
    isPartOf: { "@id": softwareId(base) },
  };
}

export type BrowserExtensionInfo = {
  name: string;
  description: string;
  installUrl: string;
  path: string;
};

// Otto for Chrome on the page that offers it: free to install, its description naming the Pro parts.
export function browserExtensionJsonLd(
  extension: BrowserExtensionInfo,
  base: string,
  language = "en",
): JsonLdData {
  return {
    "@context": CONTEXT,
    "@type": "SoftwareApplication",
    "@id": `${absoluteUrl(extension.path, base)}#chrome-extension`,
    name: extension.name,
    description: extension.description,
    applicationCategory: "BrowserApplication",
    operatingSystem: "Chrome",
    installUrl: extension.installUrl,
    url: extension.installUrl,
    inLanguage: language,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: extension.installUrl },
    publisher: { "@id": organizationId(base) },
  };
}
