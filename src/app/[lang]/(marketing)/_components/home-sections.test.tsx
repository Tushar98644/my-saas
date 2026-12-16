import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { usePathname } from "next/navigation";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderActions } from "@/components/site/account-link";
import { HERO_CTA_ID } from "@/components/site/hero-cta-id";
import { headerCopy } from "@/components/site/site-header";
import { applicationLimit, PLAN_ORDER, PLANS, resumeLimit } from "@/config/plans";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import { trialOffered } from "@/lib/billing/intervals";
import { extensionAccess } from "@/lib/extension/plan";
import { JOB_COUNTS_FALLBACK } from "@/lib/job-feed/counts";
import { suggestedFileName } from "@/lib/resume/ops";
import { createSampleResume } from "@/lib/resume/sample";
import { ENGLISH_JSON_LD } from "@/lib/seo/json-ld";
import { HOME_PAGE } from "@/lib/seo-pages/pages";
import { generateMetadata } from "../../(home)/page";
import { EmailTrackingShowcase } from "./email-tracking-showcase";
import { ExtensionShowcase } from "./extension-showcase";
import { Faq, homeFaq } from "./faq";
import { FinalCta } from "./final-cta";
import { Hero, heroCtaCopy } from "./hero";
import { HeroCta } from "./hero-cta";
import { HowItWorks } from "./how-it-works";
import { JobsShowcase } from "./jobs-showcase";
import { priceCopy } from "./price-copy";
import { PricingTeaser } from "./pricing-teaser";
import { PrimaryCta } from "./primary-cta";
import { SectionLink } from "./section";
import { homeJsonLdLocale } from "./website-json-ld";
import { WontDo } from "./wont-do";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: vi.fn(() => "/"),
}));
vi.mock("@/lib/billing/intervals", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/billing/intervals")>()),
  trialOffered: vi.fn(() => true),
}));
const extensionStore = vi.hoisted(() => ({ url: null as string | null }));
vi.mock("@/lib/extension/store", () => ({
  get CHROME_STORE_URL() {
    return extensionStore.url;
  },
}));

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const realStore =
  await vi.importActual<typeof import("@/lib/extension/store")>("@/lib/extension/store");

const EN = englishMessages();
const SAME = (path: string) => path;
const HOME = { t: EN.home, format: formatFor("en"), href: SAME };
const PRICES = priceCopy(EN.pricing, HOME.format);
const FAQ = homeFaq(HOME.t, HOME.format, SAME, PRICES);
const HEADER = await headerCopy("en");
const HOME_PAGE_SOURCE = readFileSync(
  fileURLToPath(new URL("../../(home)/page.tsx", import.meta.url)),
  "utf8",
);

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue("/");
  vi.mocked(trialOffered).mockReturnValue(true);
  extensionStore.url = realStore.CHROME_STORE_URL;
});

describe("the home page's words", () => {
  it("keep the English title and description of HOME_PAGE", async () => {
    const meta = await generateMetadata();
    expect(HOME_PAGE.absoluteTitle).toBe(true);
    expect(meta.title).toEqual({ absolute: HOME_PAGE.title });
    expect(meta.description).toBe(HOME_PAGE.description);
    expect(meta.alternates?.canonical).toBe(HOME_PAGE.path);
  });

  it("describe the site in the JSON-LD as the English pages always have", () => {
    expect(homeJsonLdLocale("en", EN.common.brand.description, SAME)).toEqual(ENGLISH_JSON_LD);
  });

  it("ask every question in the messages, in order", () => {
    expect(FAQ.map((item) => item.question)).toEqual(
      Object.values(HOME.t.faq.items).map((item) => item.question),
    );
  });
});

describe("the hero", () => {
  it("says what software reads, with the open-job count, and no kicker or chip row", () => {
    const html = renderToStaticMarkup(
      <Hero {...HOME} jobCounts={{ open: 112_345, matchable: 0 }} />,
    );
    expect(text(html)).toContain("Your whole job hunt, in one place");
    expect(text(html)).toContain("then see 112,000+ open jobs ranked for you.");
    expect(html).not.toMatch(/Free to start|<ul/);
    expect(html.match(/<em /g)).toHaveLength(1);
  });

  it("shows one real check screen, loaded first, with a phone screen for small phones", () => {
    const html = renderToStaticMarkup(<Hero {...HOME} jobCounts={JOB_COUNTS_FALLBACK} />);
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html).toMatch(/fetchpriority="high"/i);
    expect(html).toContain('media="(max-width: 639px)"');
    expect(html).toContain("/home/hero-studio-2048.webp");
    expect(html).toContain('type="image/avif"');
  });

  it("leaves the count out until there's a real one", () => {
    const html = renderToStaticMarkup(<Hero {...HOME} jobCounts={{ open: 50, matchable: 0 }} />);
    expect(text(html)).toContain("then see open jobs ranked for you.");
    expect(text(html)).not.toMatch(/\d+\+ open jobs/);
  });
});

describe("the hero's call to action", () => {
  it("asks for the file, says what happens to it and offers the job match check", () => {
    const html = renderToStaticMarkup(<HeroCta copy={heroCtaCopy(HOME.t, SAME)} />);
    expect(html).toContain(`id="${HERO_CTA_ID}"`);
    expect(html).toContain('href="/studio"');
    expect(text(html)).toContain(HOME.t.cta.check);
    expect(text(html)).toContain("Free, no signup. Your file is read, then deleted.");
    expect(html).toContain('href="/job-match"');
    expect(text(html)).toContain("Have a job post? Check your match");
  });

  it("links the job match check in the page's language", () => {
    const html = renderToStaticMarkup(
      <HeroCta copy={heroCtaCopy(HOME.t, (path) => `/es${path}`)} />,
    );
    expect(html).toContain('href="/es/job-match"');
  });

  it("goes back to the resume this browser already holds", () => {
    const html = renderToStaticMarkup(<PrimaryCta copy={HOME.t.cta} savedTitle="Design lead" />);
    expect(html).toContain('href="/studio"');
    expect(text(html)).toBe("Continue with Design lead");
  });
});

describe("the header's button", () => {
  it("waits on the home page until the hero's own button scrolls away", () => {
    const html = renderToStaticMarkup(<HeaderActions copy={HEADER} />);
    expect(html).toMatch(/class="[^"]*\binvisible\b[^"]*"[^>]*>Add my resume/);
    expect(html).toContain("max-md:h-10");
  });

  it("shows straight away on every other page", () => {
    vi.mocked(usePathname).mockReturnValue("/pricing");
    const html = renderToStaticMarkup(<HeaderActions copy={HEADER} />);
    expect(html).toContain("Add my resume");
    expect(html).not.toMatch(/\binvisible\b/);
  });
});

describe("the pricing teaser", () => {
  it("is two lines and a link, with the trial when it's on sale", () => {
    const html = renderToStaticMarkup(<PricingTeaser {...HOME} prices={PRICES} />);
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(text(html)).toContain(
      "Free: check, fix and download 1 resume as a PDF, with 3 line fixes and 2 tailored versions a month from Otto.",
    );
    expect(text(html)).toContain(
      "Pro, $15 a month: more tailoring, cover letters, every job match, up to 25 resumes and 1,000 tracked applications.",
    );
    expect(text(html)).toContain("Try 7 days for $1.");
    expect(html).toContain('href="/pricing"');
    expect(text(html)).toContain("See pricing");
  });

  it("drops the trial when it isn't offered", () => {
    vi.mocked(trialOffered).mockReturnValue(false);
    const html = renderToStaticMarkup(<PricingTeaser {...HOME} prices={PRICES} />);
    expect(text(html)).not.toMatch(/\$1\b|Try \d+ days/);
    expect(text(html)).toContain("Cancel anytime.");
  });
});

describe("the home page's sections", () => {
  it("draw each section link as the kit's ghost key, with its arrow", () => {
    const html = renderToStaticMarkup(<SectionLink href="/pricing">See pricing</SectionLink>);
    expect(html).toMatch(/<a class="[^"]*btnGhost[^"]*" href="\/pricing">See pricing<svg /);
  });

  it("tell in step 5 that every format reads top to bottom", () => {
    expect(text(renderToStaticMarkup(<HowItWorks {...HOME} />))).toContain(
      "Every format reads top to bottom, with headings on their own lines, on Letter or A4.",
    );
  });

  it("leave What's inside off the page", () => {
    expect(HOME_PAGE_SOURCE).not.toMatch(/FeaturesOverview|features-overview/);
  });
});

const count = new Intl.NumberFormat("en-US");

describe("the home page's copy", () => {
  it("takes Free's and Pro's resume and application numbers from the plans", () => {
    const teaser = text(renderToStaticMarkup(<PricingTeaser {...HOME} prices={PRICES} />));
    expect(teaser).toContain(`download ${resumeLimit("free")} resume as a PDF`);
    expect(teaser).toContain(
      `up to ${count.format(resumeLimit("pro"))} resumes and ${count.format(applicationLimit("pro"))} tracked applications`,
    );
    expect(teaser).not.toMatch(/full tracker|unlimited/i);
  });

  it("says jobs are of the person's own kind of work, read for meaning, from boards worldwide", () => {
    const jobs = text(
      renderToStaticMarkup(<JobsShowcase {...HOME} jobCounts={JOB_COUNTS_FALLBACK} />),
    );
    expect(jobs).toContain("shows only jobs in your line of work, best fit first");
    expect(jobs).toContain(
      "so a Software Engineer sees Backend Developer posts but not support or sales ones",
    );
    expect(jobs).toContain("and one switch hides them");
    expect(jobs).toContain("in the US, the UK, Australia, Latin America, Europe and more");
  });

  it("writes the open-job count in the page's language", () => {
    const de = { ...HOME, format: formatFor("de") };
    const jobs = text(
      renderToStaticMarkup(<JobsShowcase {...de} jobCounts={{ open: 81_234, matchable: 0 }} />),
    );
    expect(jobs).toContain("81.000+ open jobs");
    const hero = text(
      renderToStaticMarkup(<Hero {...de} jobCounts={{ open: 50, matchable: 0 }} />),
    );
    expect(hero).toContain("open jobs ranked for you");
    expect(hero).not.toMatch(/\d+\+ open jobs/);
  });

  it("never advertises email reminders, and Otto for Chrome only as coming soon until it's in the store", () => {
    const others = [
      <Hero key="hero" {...HOME} jobCounts={JOB_COUNTS_FALLBACK} />,
      <HowItWorks key="how" {...HOME} />,
      <JobsShowcase key="jobs" {...HOME} jobCounts={JOB_COUNTS_FALLBACK} />,
      <EmailTrackingShowcase key="email" {...HOME} />,
      <WontDo key="wont" {...HOME} />,
      <PricingTeaser key="pricing" {...HOME} prices={PRICES} />,
      <Faq key="faq" t={HOME.t} items={FAQ} />,
      <FinalCta key="cta" {...HOME} />,
    ]
      .map((section) => text(renderToStaticMarkup(section)))
      .join(" ");
    expect(others).not.toMatch(/chrome|extension/i);
    const extension = text(renderToStaticMarkup(<ExtensionShowcase {...HOME} />));
    const comingSoon = realStore.CHROME_STORE_URL === null;
    expect(/coming soon/i.test(extension)).toBe(comingSoon);
    expect(/add to chrome/i.test(extension)).toBe(!comingSoon);
    const page = `${others} ${extension}`;
    expect(page).not.toMatch(/we('ll| will) email|by email|email (you|reminders?)/i);
  });
});

const STORE_URL =
  "https://chromewebstore.google.com/detail/otto-for-chrome/abcdefghijklmnopabcdefghijklmnop";
// The page's own English list: no comma before "and".
const plansWith = (tool: "tailor" | "letter" | "fill") => {
  const names = PLAN_ORDER.filter((plan) => extensionAccess(plan)[tool]).map(
    (plan) => PLANS[plan].name,
  );
  const last = names.pop() ?? "";
  return names.length ? `${names.join(", ")} and ${last}` : last;
};

describe("Otto for Chrome on the home page", () => {
  it("sits after Job Matches, in the focused section order", () => {
    expect(HOME_PAGE_SOURCE).toMatch(
      /<HomeHero \/>\s*<ProofStrip \/>\s*<JobMatches \/>\s*<ChromeBand \/>\s*<McpBand \/>\s*<Setup \/>\s*<MoreTools \/>\s*<HomePricing \/>\s*<Closing \/>/,
    );
  });

  it("says what it does, with the plans for each tool taken from its own rules", () => {
    const html = renderToStaticMarkup(<ExtensionShowcase {...HOME} />);
    const copy = text(html);
    expect(html).toContain('aria-labelledby="extension-showcase-title"');
    expect(html).toMatch(
      /<h2 id="extension-showcase-title"[^>]*>Apply faster, right from the job post<\/h2>/,
    );
    expect(html.match(/<h3 /g)).toHaveLength(4);
    expect(copy).toContain(
      "See how well you match before you read the whole post, save it to your board in one click, and let Otto fill long application forms from your resume. You check every answer and press Submit.",
    );
    expect(copy).toContain(
      "On LinkedIn, Naukri and company career pages, Otto's badge shows which of the post's skills your resume has and which it's missing. The check runs in your browser and never sends the post anywhere.",
    );
    expect(copy).toContain(
      "Save puts the job in To apply on your Applications board, with a copy of the post in case it's taken down.",
    );
    expect(plansWith("tailor")).toBe("Free, Pro and Max");
    expect(plansWith("letter")).toBe("Pro and Max");
    expect(copy).toContain(
      `On ${plansWith("tailor")}, Tailor opens Otto with your resume tailored to that job. On ${plansWith("letter")}, Letter opens a cover letter for it.`,
    );
    expect(copy).toContain(
      `On ${plansWith("fill")}, Otto fills Greenhouse, Lever, Ashby and Workday forms from your resume and saved answers. You check it and press Submit. Otto never fills self-identification or consent questions.`,
    );
    expect([...html.matchAll(/role="img" aria-label="([^"]+)"/g)].map((match) => match[1])).toEqual(
      [
        "Example: Otto&#x27;s badge in the corner of a Senior Product Designer post, with 3 of 4 skills found and accessibility missing.",
        "Example: Fill with Otto on Northwind&#x27;s application form, with 6 fields filled, the resume attached, a drafted answer to &quot;Why Northwind?&quot; and the gender question left blank for you.",
      ],
    );
    expect(copy).toContain("On the job post");
    expect(copy).toContain("On the application form");
  });

  it("draws Fill with Otto as the extension does it, with the sample person and the panel's own words", () => {
    const html = renderToStaticMarkup(<ExtensionShowcase {...HOME} />);
    const copy = text(html).replace(/ \./g, ".");
    const sample = createSampleResume();
    const [first, last] = sample.basics.name.split(" ");
    for (const value of [first, last, sample.basics.email, sample.experience[0]?.company]) {
      expect(copy).toContain(`${value}`);
    }
    expect(copy).toContain(sample.basics.links[0]?.url ?? "missing link");
    const file = suggestedFileName(sample);
    expect(copy).toContain(`Resume/CV ${file}`);
    expect(copy).toContain("Why Northwind? Draft with Otto");
    expect(copy).toContain("Gender Select…");
    expect(copy).toContain("Submit application");
    // Six filled fields and the attached file are tinted; the self-identification question isn't.
    expect(html.match(/bg-lavender\/50/g)).toHaveLength(7);
    expect(html).not.toMatch(/bg-lavender\/50[^>]*>Select…/);
    expect(copy).toContain(`Otto · Greenhouse Filled 6 fields and attached ${file}.`);
    expect(copy).toContain(
      "Left for you: 1 self-identification or consent question. Otto never answers those.",
    );
    expect(copy).toContain(
      "Check every answer, then press Submit yourself. Otto never sends a form.",
    );
  });

  it("says it's coming soon, with no install button or store link, while the store listing isn't set", () => {
    extensionStore.url = null;
    const html = renderToStaticMarkup(<ExtensionShowcase {...HOME} />);
    const copy = text(html);
    expect(copy).toContain("Otto for Chrome · coming soon");
    expect(copy).toContain("Coming soon Not in the Chrome Web Store yet.");
    expect(copy).not.toMatch(/add to chrome|install/i);
    expect(html).not.toContain("<a ");
    expect(html).not.toMatch(/chromewebstore|chrome\.google\.com/);
  });

  it("offers Add to Chrome, linking to the store, once the listing is set", () => {
    extensionStore.url = STORE_URL;
    const html = renderToStaticMarkup(<ExtensionShowcase {...HOME} />);
    const copy = text(html);
    expect(html).toContain(`href="${STORE_URL}" target="_blank" rel="noopener noreferrer"`);
    expect(copy).toContain("Add to Chrome (opens in a new tab)");
    expect(copy).not.toMatch(/coming soon|Chrome Web Store yet/i);
    expect(html.match(/<a /g)).toHaveLength(1);
  });
});
