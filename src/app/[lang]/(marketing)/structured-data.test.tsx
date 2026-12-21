import type { Metadata } from "next";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pageMetadata, TITLE_SUFFIX } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { noAccountTools } from "@/content/free-tools";
import { TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { boardPageHtml } from "@/i18n/messages-testing";
import { localizedPath } from "@/i18n/pages";
import { setRootLang } from "@/i18n/testing";
import { billingOffer } from "@/features/billing/lib/intervals";
import { ATS_GUIDES } from "@/content/ats";
import { COMPETITORS } from "@/content/compare";
import { absoluteUrl } from "@/lib/seo/urls";
import { ROLE_EXAMPLES } from "@/content/examples";
import {
  atsGuideMeta,
  atsIndexMeta,
  compareIndexMeta,
  compareMeta,
  exampleMeta,
  examplesIndexMeta,
} from "@/components/marketing/seo-copy";
import { generateMetadata as acceptableUseMetadata } from "./acceptable-use/page";
import TrackerPage, { generateMetadata as trackerMetadata } from "./job-application-tracker/page";
import { generateMetadata as studentsMetadata } from "./students/page";
import { generateMetadata as aboutMetadata } from "./about/page";
import JobMatchPage, { generateMetadata as jobMatchMetadata } from "./job-match/page";
import ExtensionPage, {
  generateMetadata as extensionMetadata,
} from "../(site)/chrome-extension/page";
import CompaniesPage, { generateMetadata as companiesMetadata } from "../(site)/companies/page";
import CompanyPage, { generateMetadata as companyMetadata } from "../(site)/company/page";
import FreeToolsPage, { generateMetadata as freeToolsMetadata } from "../(site)/free-tools/page";
import LoginPage, { generateMetadata as loginMetadata } from "../(site)/login/page";
import MapPage, { generateMetadata as mapMetadata } from "../(site)/map/page";
import HomePage, { generateMetadata as homeMetadata } from "../(site)/page";
import PricingPage, { generateMetadata as pricingMetadata } from "../(site)/pricing/page";
import SalariesPage, { generateMetadata as salariesMetadata } from "../(site)/salaries/page";
import { generateMetadata as privacyMetadata } from "./privacy/page";
import { generateMetadata as refundsMetadata } from "./refunds/page";
import ResumeBuilderPage, { generateMetadata as builderMetadata } from "./resume-builder/page";
import ResumeTemplatesPage, {
  generateMetadata as templatesMetadata,
} from "./resume-templates/page";
import { generateMetadata as termsMetadata } from "./terms/page";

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

// No database here: the board's pages show their loading state.
vi.mock("@/features/board/lib/first-jobs", () => ({
  firstJobs: async () => null,
  firstCompanies: async () => null,
  firstSalaries: async () => null,
  firstPlaces: async () => null,
}));
vi.mock("@/features/board/lib/startup-links", () => ({ startupLinks: async () => null }));

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ prefetch: () => {}, push: () => {}, replace: () => {} }),
}));

afterEach(() => setRootLang("en"));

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

const homeHtml = () => boardPageHtml(HomePage());
const pricingHtml = () => boardPageHtml(PricingPage());

// FAQPage earns no rich result for a site like this one, so pages show their questions and mark none up.
describe("FAQ markup", () => {
  it.each([
    ["home", homeHtml],
    ["pricing", pricingHtml],
    ["job match", async () => renderToStaticMarkup(await JobMatchPage())],
    ["resume templates", async () => renderToStaticMarkup(await ResumeTemplatesPage())],
    ["resume builder", async () => renderToStaticMarkup(await ResumeBuilderPage())],
    ["job application tracker", async () => renderToStaticMarkup(await TrackerPage())],
  ])("on %s shows the questions and answers, with no FAQPage markup", async (_, render) => {
    const html = await render();
    expect(visibleFaq(html).length).toBeGreaterThan(2);
    expect(ofType(html, "FAQPage")).toEqual([]);
  });

  it("stays off a page that shows no questions and answers", async () => {
    const html = await boardPageHtml(MapPage());
    expect(visibleFaq(html)).toEqual([]);
    expect(ofType(html, "FAQPage")).toEqual([]);
  });
});

describe("page JSON-LD", () => {
  it("home names the site, its publisher with a logo, and the app with its offers", async () => {
    const html = await homeHtml();
    const [organization] = ofType(html, "Organization");
    expect(organization).toMatchObject({ name: BRAND.name, logo: { "@type": "ImageObject" } });
    const [app] = ofType(html, "WebApplication");
    expect(app).toMatchObject({ applicationCategory: "BusinessApplication" });
    // Free, then each length of Pro on sale, at the price the pricing page shows.
    const offers = app?.offers as { price: string; url: string }[];
    expect(offers).toHaveLength(1 + billingOffer().pro.length);
    // React puts an empty comment between the $ and the number.
    const pricing = (await pricingHtml()).replaceAll("<!-- -->", "");
    for (const { price, url } of offers) {
      expect(pricing).toContain(`$${price}<`);
      expect(url).toBe(absoluteUrl("/pricing"));
    }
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

  it("free tools links every no-account tool, with no ItemList", async () => {
    const html = await boardPageHtml(FreeToolsPage());
    for (const tool of noAccountTools()) expect(html).toContain(`href="${tool.page.path}"`);
    expect(ofType(html, "ItemList")).toEqual([]);
  });

  it("the Chrome extension's page files it as a free browser app, with the way to the store", async () => {
    const html = await boardPageHtml(ExtensionPage());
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
    expect(html).toContain(`href="${CHROME_STORE_URL}"`);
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
    ["/companies", await companiesMetadata()],
    ["/map", await mapMetadata()],
    ["/salaries", await salariesMetadata()],
    ["/chrome-extension", await extensionMetadata()],
    ["/job-match", await jobMatchMetadata()],
    ["/free-tools", await freeToolsMetadata()],
    ["/resume-builder", await builderMetadata()],
    ["/job-application-tracker", await trackerMetadata()],
    ["/students", await studentsMetadata()],
    ["/about", await aboutMetadata()],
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

// The job board's pages (src/app/[lang]/(site)), in every language.
const BOARD: [path: string, page: () => Promise<unknown>, meta: () => Promise<Metadata>][] = [
  ["/", HomePage, homeMetadata],
  ["/companies", CompaniesPage, companiesMetadata],
  ["/map", MapPage, mapMetadata],
  ["/salaries", SalariesPage, salariesMetadata],
  ["/pricing", PricingPage, pricingMetadata],
  ["/free-tools", FreeToolsPage, freeToolsMetadata],
  ["/chrome-extension", ExtensionPage, extensionMetadata],
  ["/login", LoginPage, loginMetadata],
];

describe("the job board's pages", () => {
  it.each(BOARD)(
    "%s has one h1 and its own address in every language",
    async (path, page, meta) => {
      for (const locale of ENABLED_LOCALES) {
        setRootLang(localeSegment(locale));
        const html = await boardPageHtml((await page()) as ReactNode);
        expect(html.match(/<h1[\s>]/g), `${locale} ${path}`).toHaveLength(1);
        const { alternates, robots } = await meta();
        if (path === "/login") {
          expect(robots).toMatchObject({ index: false });
          continue;
        }
        expect(robots, locale).toBeUndefined();
        expect(alternates?.canonical, locale).toBe(localizedPath(locale, path));
        expect(alternates?.languages, locale).toEqual({
          ...Object.fromEntries(
            ENABLED_LOCALES.map((other) => [other, localizedPath(other, path)]),
          ),
          "x-default": path,
        });
      }
    },
  );

  it("/company/<slug>, one static page for every company, stays out of search", async () => {
    const meta = await companyMetadata();
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates).toBeUndefined();
    expect(await boardPageHtml(CompanyPage())).not.toContain("application/ld+json");
  });
});
