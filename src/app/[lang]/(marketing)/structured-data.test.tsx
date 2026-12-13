import type { Metadata } from "next";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { JOB_COUNTS_FALLBACK } from "@/lib/job-feed/counts";
import { noAccountTools } from "@/lib/seo-pages/free-tools";
import { TEMPLATE_LIST } from "@/lib/pdf/templates";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { ATS_IDS } from "@/lib/seo-pages/ats";
import { COMPETITORS } from "@/lib/seo-pages/compare";
import { ROLE_EXAMPLES } from "@/lib/seo-pages/examples";
import { generateMetadata as acceptableUseMetadata } from "./acceptable-use/page";
import AtsGuidePage, { generateMetadata as guideMetadata } from "./ats/[system]/page";
import { generateMetadata as atsMetadata } from "./ats/page";
import ComparePage, { generateMetadata as compareMetadata } from "./compare/[competitor]/page";
import { generateMetadata as compareIndexMetadata } from "./compare/page";
import TrackerPage, { generateMetadata as trackerMetadata } from "./job-application-tracker/page";
import FreeToolsPage, { generateMetadata as freeToolsMetadata } from "./free-tools/page";
import JobMatchPage, { generateMetadata as jobMatchMetadata } from "./job-match/page";
import HomePage, { generateMetadata as homeMetadata } from "../(home)/page";
import PricingPage, { generateMetadata as pricingMetadata } from "./pricing/page";
import { generateMetadata as privacyMetadata } from "./privacy/page";
import { generateMetadata as refundsMetadata } from "./refunds/page";
import ResumeBuilderPage, { generateMetadata as builderMetadata } from "./resume-builder/page";
import ExamplePage, { generateMetadata as exampleMetadata } from "./resume-examples/[role]/page";
import ResumeExamplesPage, { generateMetadata as examplesMetadata } from "./resume-examples/page";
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
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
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

const pricingHtml = async () => renderToStaticMarkup(await PricingPage());
const guideHtml = async (system: string) =>
  renderToStaticMarkup(await AtsGuidePage({ params: Promise.resolve({ system }) }));
const compareHtml = async (competitor: string) =>
  renderToStaticMarkup(await ComparePage({ params: Promise.resolve({ competitor }) }));
const exampleHtml = async (role: string) =>
  renderToStaticMarkup(await ExamplePage({ params: Promise.resolve({ role }) }));

// FAQPage earns no rich result for a site like this one, so pages show their questions and mark none up.
describe("FAQ markup", () => {
  it.each([
    ["pricing", pricingHtml],
    ["job match", async () => renderToStaticMarkup(await JobMatchPage())],
    ["free tools", async () => renderToStaticMarkup(await FreeToolsPage())],
    ["resume templates", async () => renderToStaticMarkup(await ResumeTemplatesPage())],
    ["resume builder", async () => renderToStaticMarkup(await ResumeBuilderPage())],
    ["job application tracker", async () => renderToStaticMarkup(await TrackerPage())],
    ...ROLE_EXAMPLES.map((example): [string, () => Promise<string>] => [
      `the ${example.slug} example`,
      () => exampleHtml(example.slug),
    ]),
  ])("on %s shows the questions and answers, with no FAQPage markup", async (_, render) => {
    const html = await render();
    expect(visibleFaq(html).length).toBeGreaterThan(2);
    expect(ofType(html, "FAQPage")).toEqual([]);
  });

  it("stays off pages that show no questions and answers, the home page included", async () => {
    const home = await homeHtml();
    for (const html of [home, await guideHtml("workday"), await compareHtml("jobscan")]) {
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

  it.each(ATS_IDS)("the %s guide is a tech article headlined like its h1", async (system) => {
    const html = await guideHtml(system);
    const [article] = ofType(html, "TechArticle");
    const h1 = words(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!);
    expect(article?.headline).toBe(h1);
    for (const source of article?.citation as { url: string }[]) {
      expect(html).toContain(`href="${source.url.replace(/&/g, "&amp;")}"`);
    }
    expect(ofType(html, "BreadcrumbList")).toHaveLength(1);
  });

  it.each(COMPETITORS.map((c) => c.slug))(
    "the %s comparison is an article headlined like its h1",
    async (slug) => {
      const html = await compareHtml(slug);
      const [article] = ofType(html, "Article");
      const h1 = words(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!);
      expect(article?.headline).toBe(h1);
      expect(html.toLowerCase()).toContain(`datetime="${String(article?.dateModified)}"`);
      expect(ofType(html, "BreadcrumbList")).toHaveLength(1);
    },
  );

  it("the examples page links every example at its own page, with no ItemList", async () => {
    const html = renderToStaticMarkup(await ResumeExamplesPage());
    for (const example of ROLE_EXAMPLES) {
      expect(html).toContain(`href="/resume-examples/${example.slug}"`);
      expect(words(html)).toContain(example.role);
    }
    expect(ofType(html, "ItemList")).toEqual([]);
    expect(ofType(html, "BreadcrumbList")).toHaveLength(1);
  });

  it.each(ROLE_EXAMPLES.map((example) => example.slug))(
    "the %s example shows its resume as text under the page's one h1",
    async (slug) => {
      const html = await exampleHtml(slug);
      const example = ROLE_EXAMPLES.find((item) => item.slug === slug)!;
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
      expect(words(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!)).toBe(
        `${example.role} resume example`,
      );
      expect(words(html)).toContain(example.resume.basics.name);
      for (const job of example.resume.experience ?? []) {
        for (const line of job.bullets) expect(words(html)).toContain(line);
      }
      expect(ofType(html, "BreadcrumbList")).toHaveLength(1);
    },
  );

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

async function publicMetadata(): Promise<[string, Metadata][]> {
  return [
    ["/", await homeMetadata()],
    ["/pricing", await pricingMetadata()],
    ["/job-match", await jobMatchMetadata()],
    ["/free-tools", await freeToolsMetadata()],
    ["/resume-builder", await builderMetadata()],
    ["/job-application-tracker", await trackerMetadata()],
    ["/resume-examples", await examplesMetadata()],
    ...(await Promise.all(
      ROLE_EXAMPLES.map(async ({ slug }): Promise<[string, Metadata]> => [
        `/resume-examples/${slug}`,
        await exampleMetadata({ params: Promise.resolve({ role: slug }) }),
      ]),
    )),
    ["/resume-templates", await templatesMetadata()],
    ["/ats", await atsMetadata()],
    ...(await Promise.all(
      ATS_IDS.map(async (system): Promise<[string, Metadata]> => [
        `/ats/${system}`,
        await guideMetadata({ params: Promise.resolve({ system }) }),
      ]),
    )),
    ["/compare", await compareIndexMetadata()],
    ...(await Promise.all(
      COMPETITORS.map(async ({ slug }): Promise<[string, Metadata]> => [
        `/compare/${slug}`,
        await compareMetadata({ params: Promise.resolve({ competitor: slug }) }),
      ]),
    )),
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
