import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { applicationLimit } from "@/config/plans";
import { ATS_IDS } from "@/content/ats";
import { seoPages } from "@/content/pages";
import { SEO_PATHS, atsPath } from "@/content/paths";
import { TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import TrackerPage, {
  generateMetadata as trackerMetadata,
} from "@/app/[lang]/(marketing)/job-application-tracker/page";
import ResumeBuilderPage from "@/app/[lang]/(marketing)/resume-builder/page";
import ResumeTemplatesPage from "@/app/[lang]/(marketing)/resume-templates/page";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

const decode = (html: string) =>
  html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
const text = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
const anchors = (html: string) => [...html.matchAll(/<a [^>]*>/g)].map((match) => match[0]);
const hrefOf = (tag: string) => decode(/href="([^"]+)"/.exec(tag)?.[1] ?? "");

const INTERNAL = new Set<string>([
  ROUTES.home,
  ROUTES.studio,
  ROUTES.pricing,
  ROUTES.privacy,
  ROUTES.dashboardApplications,
  SEO_PATHS.jobMatch,
  ...seoPages().map((page) => page.path),
  ...ATS_IDS.map(atsPath),
]);

function checkPage(html: string) {
  expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
  expect(html).not.toMatch(/<main[\s>]/);
  expect(html).toContain('"@type":"BreadcrumbList"');
  for (const tag of anchors(html)) {
    const href = hrefOf(tag);
    if (href.startsWith("#") || href.startsWith("mailto:")) continue;
    if (href.startsWith("https://")) {
      expect(tag, href).toContain('target="_blank"');
      expect(tag, href).toContain('rel="noopener noreferrer"');
      continue;
    }
    expect(INTERNAL.has(href), href).toBe(true);
  }
}

// The ATS guides, comparisons and resume examples are lean files now; their tests moved with them to
// src/lean/pages/{ats,compare,resume-examples}.test.ts.

const count = new Intl.NumberFormat("en-US");

const TOOLS = [
  {
    name: "job application tracker",
    Page: TrackerPage,
    meta: trackerMetadata,
    path: SEO_PATHS.applicationTracker,
    keyword: "job application tracker",
    app: ROUTES.dashboardApplications,
    facts: [
      `both track up to ${count.format(applicationLimit("free"))} applications.`,
      "Pro adds every job match with its apply link",
    ],
  },
];

describe("tool pages", () => {
  it.each(TOOLS)(
    "the $name page has its keyword in one h1, its canonical, JSON-LD and CTAs",
    async ({ Page, meta: generateMetadata, path, keyword, app, facts }) => {
      const html = renderToStaticMarkup(await Page());
      const meta = await generateMetadata();
      checkPage(html);
      const h1 = text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? "");
      expect(h1.toLowerCase()).toContain(keyword);
      expect(meta.alternates?.canonical).toBe(path);
      expect(meta.openGraph).toMatchObject({ url: path });
      expect(html).not.toContain('"@type":"FAQPage"');
      expect(html.match(new RegExp(`href="${app}"`, "g"))).toHaveLength(2);
      for (const href of [ROUTES.pricing, SEO_PATHS.jobMatch, ROUTES.studio]) {
        expect(html, href).toContain(`href="${href}"`);
      }
      const related = html.slice(html.indexOf('id="related-title"'));
      const others = TOOLS.filter((tool) => tool.path !== path).map((tool) => tool.path);
      for (const href of [...others, SEO_PATHS.resumeExamples]) {
        expect(related, href).toContain(`href="${href}"`);
      }
      for (const fact of facts) expect(text(html)).toContain(fact);
    },
  );
});

describe("resume builder", () => {
  it("the builder links only to known pages, under one h1", async () => {
    const html = renderToStaticMarkup(await ResumeBuilderPage());
    checkPage(html);
    for (const path of [ROUTES.studio, ROUTES.pricing, SEO_PATHS.resumeExamples]) {
      expect(html).toContain(`href="${path}"`);
    }
  });
});

describe("resume templates page", () => {
  let html = "";
  beforeAll(async () => {
    html = renderToStaticMarkup(await ResumeTemplatesPage());
  });

  it("shows each format, says which are free, and offers each one", () => {
    checkPage(html);
    const words = text(html);
    for (const info of TEMPLATE_LIST) {
      expect(html).toContain(`id="format-${info.id}"`);
      expect(words).toContain(info.description);
    }
    expect(html.match(/>Use this format</g)).toHaveLength(TEMPLATE_LIST.length);
    for (const info of TEMPLATE_LIST) {
      expect(html).toContain(`Use this format<span class="sr-only">: ${info.name}</span>`);
      expect(html).toContain(`aria-label="See the full ${info.name} page"`);
    }
    expect(words).not.toMatch(/offers Pro first/i);
    expect(words).not.toMatch(/reads every one/i);
    // The intro names the free formats; the cards carry no Free or Pro label.
    expect(words).toMatch(/Classic and Compact are free to download/);
    expect(html.match(/>(Free|Pro)</g)).toBeNull();
  });

  it("loads every preview lazily, since none is the page's largest paint", () => {
    // Each format's preview, and the pictures of the three tools at the end.
    expect(html.match(/loading="lazy"/g)).toHaveLength(TEMPLATE_LIST.length + 3);
  });
});
