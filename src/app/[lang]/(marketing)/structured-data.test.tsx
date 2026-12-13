import type { Metadata } from "next";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { pageMetadata, TITLE_SUFFIX } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { JOB_COUNTS_FALLBACK } from "@/lib/job-feed/counts";
import { noAccountTools } from "@/lib/seo-pages/free-tools";
import { TEMPLATE_LIST } from "@/lib/pdf/templates";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "@/lean/assets";
import { pricingMetadata as leanPricingMetadata, renderPricing } from "@/lean/pages/pricing";
import { billingOffer, creditOffered, trialOffered } from "@/lib/billing/intervals";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { ATS_GUIDES } from "@/lib/seo-pages/ats";
import { COMPETITORS } from "@/lib/seo-pages/compare";
import { ROLE_EXAMPLES } from "@/lib/seo-pages/examples";
import {
  atsGuideMeta,
  atsIndexMeta,
  compareIndexMeta,
  compareMeta,
  exampleMeta,
  examplesIndexMeta,
} from "./_components/seo-copy";
import { generateMetadata as acceptableUseMetadata } from "./acceptable-use/page";
import TrackerPage, { generateMetadata as trackerMetadata } from "./job-application-tracker/page";
import FreeToolsPage, { generateMetadata as freeToolsMetadata } from "./free-tools/page";
import JobMatchPage, { generateMetadata as jobMatchMetadata } from "./job-match/page";
import HomePage, { generateMetadata as homeMetadata } from "../(home)/page";
import { generateMetadata as privacyMetadata } from "./privacy/page";
import { generateMetadata as refundsMetadata } from "./refunds/page";
import ResumeBuilderPage, { generateMetadata as builderMetadata } from "./resume-builder/page";
import ResumeTemplatesPage, {
  generateMetadata as templatesMetadata,
} from "./resume-templates/page";
import { generateMetadata as termsMetadata } from "./terms/page";

vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return { Inter: font(), EB_Garamond: font(), Geist_Mono: font() };
});

vi.mock("@/lib/job-feed/live-counts", () => ({
  loadJobCounts: async () => JOB_COUNTS_FALLBACK,
}));

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

type Node = Record<string, unknown>;

const decode = (html: string) =>
  html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const words = (html: string) =>
  decode(html.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();

// Every JSON-LD node on the page, graphs opened up.
function nodesOf(html: string): Node[] {
  const scripts = [
    ...html.matchAll(/<script type="?application\/ld\+json"?>([\s\S]*?)<\/script>/g),
  ];
  return scripts.flatMap((match) => {
    const data = JSON.parse(match[1]!) as Node;
    return (data["@graph"] as Node[] | undefined) ?? [data];
  });
}

const ofType = (html: string, type: string) =>
  nodesOf(html).filter((node) => node["@type"] === type);

// The questions and answers in the page's FAQ lists, as a reader sees them.
function visibleFaq(html: string): { question: string; answer: string }[] {
  return [...html.matchAll(/<details[^>]*>([\s\S]*?)<\/details>/g)].map((match) => {
    const [, summary = "", answer = ""] = /<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*)/.exec(
      match[1]!,
    )!;
    return { question: words(summary), answer: words(answer) };
  });
}

// The home page's sections are async server components, so it streams the way Next renders it.
async function homeHtml(): Promise<string> {
  const stream = await renderToReadableStream(await HomePage());
  await stream.allReady;
  return new Response(stream).text();
}

// The pricing page is lean HTML now (src/lean/pages/pricing.tsx), printed from the same offer and words.
const pricingHtml = () =>
  renderPricing(
    "en",
    {
      offer: billingOffer(),
      trial: trialOffered(),
      credit: creditOffered(),
      jobCounts: JOB_COUNTS_FALLBACK,
    },
    TEST_ASSETS,
  );
const pricingMetadata = () => leanPricingMetadata("en", trialOffered());

// FAQPage earns no rich result for a site like this one, so pages show their questions and mark none up.
describe("FAQ markup", () => {
  it.each([
    ["pricing", pricingHtml],
    ["job match", async () => renderToStaticMarkup(await JobMatchPage())],
    ["free tools", async () => renderToStaticMarkup(await FreeToolsPage())],
    ["resume templates", async () => renderToStaticMarkup(await ResumeTemplatesPage())],
    ["resume builder", async () => renderToStaticMarkup(await ResumeBuilderPage())],
    ["job application tracker", async () => renderToStaticMarkup(await TrackerPage())],
  ])("on %s shows the questions and answers, with no FAQPage markup", async (_, render) => {
    const html = await render();
    expect(visibleFaq(html).length).toBeGreaterThan(2);
    expect(ofType(html, "FAQPage")).toEqual([]);
  });

  it("stays off pages that show no questions and answers, the home page included", async () => {
    const home = await homeHtml();
    for (const html of [home]) {
      expect(visibleFaq(html)).toEqual([]);
      expect(ofType(html, "FAQPage")).toEqual([]);
    }
  });
});

describe("page JSON-LD", () => {
  it("home names the site, its publisher with a logo, and the app with its offers", async () => {
    const html = await homeHtml();
    const [organization] = ofType(html, "Organization");
    expect(organization).toMatchObject({ name: BRAND.name, logo: { "@type": "ImageObject" } });
    const [app] = ofType(html, "WebApplication");
    expect(app).toMatchObject({ applicationCategory: "BusinessApplication" });
    const [pricingApp] = ofType(await pricingHtml(), "WebApplication");
    expect(app?.offers).toEqual(pricingApp?.offers);
  });

  it("job match is a free web app described by the words under its heading", async () => {
    const html = renderToStaticMarkup(await JobMatchPage());
    const [app] = ofType(html, "WebApplication");
    expect(app).toMatchObject({
      isAccessibleForFree: true,
      url: expect.stringMatching(/\/job-match$/),
    });
    expect(words(html)).toContain(String(app?.description));
  });

  it("free tools files Otto for Chrome as a free browser app, and links every no-account tool", async () => {
    const html = renderToStaticMarkup(await FreeToolsPage());
    expect(ofType(html, "WebApplication")).toEqual([]);
    const extensions = ofType(html, "SoftwareApplication");
    if (!CHROME_STORE_URL) {
      expect(extensions).toEqual([]);
      return;
    }
    expect(extensions).toHaveLength(1);
    expect(extensions[0]).toMatchObject({
      applicationCategory: "BrowserApplication",
      operatingSystem: "Chrome",
      installUrl: CHROME_STORE_URL,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0" },
    });
    expect(String(extensions[0]?.description)).toMatch(
      /Fill with Otto and Draft with Otto come with Pro/,
    );
    expect(html).toContain(`href="${CHROME_STORE_URL}"`);
    for (const tool of noAccountTools()) expect(html).toContain(`href="${tool.page.path}"`);
    expect(ofType(html, "ItemList")).toEqual([]);
    expect(ofType(html, "BreadcrumbList")).toHaveLength(1);
  });

  it("the templates page shows every format, in order, with no ItemList", async () => {
    const html = renderToStaticMarkup(await ResumeTemplatesPage());
    const at = TEMPLATE_LIST.map((info) => html.indexOf(`id="${info.id}"`));
    for (const index of at) expect(index).toBeGreaterThan(-1);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(ofType(html, "ItemList")).toEqual([]);
  });
});

function resolvedTitle(meta: Metadata): string {
  const { title } = meta;
  if (typeof title === "string") return `${title}${TITLE_SUFFIX}`;
  if (title && typeof title === "object" && "absolute" in title) return title.absolute;
  throw new Error("Every public page sets its own title");
}

// The guide pages are lean files (src/lean/pages): the same pageMetadata() input, in English.
async function guideMetadata(): Promise<[string, Metadata][]> {
  const format = formatFor("en");
  const [examples, ats, compare] = await Promise.all([
    loadMessages("en", "resumeExamples"),
    loadMessages("en", "ats"),
    loadMessages("en", "compare"),
  ]);
  return [
    examplesIndexMeta(examples, format),
    ...ROLE_EXAMPLES.map((example) => exampleMeta(examples, example)),
    atsIndexMeta(ats, format),
    ...ATS_GUIDES.map((guide) => atsGuideMeta(guide, { locale: "en", t: ats })),
    compareIndexMeta(compare, format),
    ...COMPETITORS.map((competitor) => compareMeta(compare, competitor)),
  ].map((meta) => [meta.path, pageMetadata(meta)]);
}

async function publicMetadata(): Promise<[string, Metadata][]> {
  return [
    ["/", await homeMetadata()],
    ["/pricing", await pricingMetadata()],
    ["/job-match", await jobMatchMetadata()],
    ["/free-tools", await freeToolsMetadata()],
    ["/resume-builder", await builderMetadata()],
    ["/job-application-tracker", await trackerMetadata()],
    ["/resume-templates", await templatesMetadata()],
    ...(await guideMetadata()),
    ["/privacy", await privacyMetadata()],
    ["/terms", await termsMetadata()],
    ["/refunds", await refundsMetadata()],
    ["/acceptable-use", await acceptableUseMetadata()],
  ];
}

describe("public page metadata", () => {
  it("gives every public page a title and description that fit a search result", async () => {
    const { min, max } = SEO_LIMITS.description;
    for (const [path, meta] of await publicMetadata()) {
      const title = resolvedTitle(meta);
      const description = String(meta.description);
      expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(title.length, `${path}: ${title}`).toBeGreaterThanOrEqual(40);
      expect(description.length, `${path}: ${description}`).toBeGreaterThanOrEqual(min);
      expect(description.length, `${path}: ${description}`).toBeLessThanOrEqual(max);
    }
  });

  it("never repeats a title or description across pages", async () => {
    const all = await publicMetadata();
    const titles = all.map(([, meta]) => resolvedTitle(meta));
    const descriptions = all.map(([, meta]) => String(meta.description));
    expect(new Set(titles).size).toBe(all.length);
    expect(new Set(descriptions).size).toBe(all.length);
  });

  it("shares the title, text and image on Open Graph at the canonical URL, Twitter reusing them", async () => {
    for (const [path, meta] of await publicMetadata()) {
      const title = resolvedTitle(meta);
      expect(meta.alternates?.canonical, path).toBe(path);
      expect(meta.openGraph, path).toMatchObject({
        url: path,
        title,
        description: meta.description,
        images: [{ url: "/opengraph-image" }],
      });
      expect(meta.twitter, path).toEqual({ card: "summary_large_image", images: [] });
    }
  });
});
