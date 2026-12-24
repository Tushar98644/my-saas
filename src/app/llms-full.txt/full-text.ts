import { amountMeta, money } from "@/features/salaries/lib/amount-copy";
import { PAY_AMOUNTS } from "@/features/salaries/lib/amounts";
import { PAY_PERIODS, payIn } from "@/features/salaries/lib/convert";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { PLAN_ORDER, PLANS, isPaidPlan } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import type { BillingOffer } from "@/features/billing/lib/intervals";
import { priceSentence } from "@/features/billing/lib/prices";
import { TEMPLATE_LIST, isProTemplate } from "@/features/resume/lib/pdf/templates";
import { nodeText } from "@/lib/seo/node-text";
import { absoluteUrl } from "@/lib/seo/urls";
import {
  GENERAL_ADVICE,
  INDEXED_ATS_GUIDES,
  type AtsGuide,
  guideHeadline,
  guideSources,
} from "@/content/ats";
import {
  COMPETITORS,
  COMPETITORS_CHECKED,
  type Competitor,
  compareSources,
  compareTitle,
  ottoReasons,
} from "@/content/compare";
import { ROLE_EXAMPLES, type RoleExample } from "@/content/examples";
import {
  LEGAL_LINKS,
  freeToolLinks,
  homeAnswers,
  linkLine,
  mcpNote,
  productOverview,
} from "@/content/llms";
import { BLOG_ARTICLES, type BlogArticle, blockLines, topText } from "@/content/blog";
import { inlineText } from "@/content/blog/inline";
import {
  ATS_INDEX_PAGE,
  BLOG_INDEX_PAGE,
  COMPARE_INDEX_PAGE,
  FREE_TOOLS_PAGE,
  HOME_PAGE,
  JOB_MATCH_PAGE,
  RELATED,
  RESUME_BUILDER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESUME_TEMPLATES_PAGE,
  type SeoPage,
  STUDENTS_PAGE,
  ABOUT_PAGE,
  TRACKER_PAGE,
  atsGuidePage,
  blogArticlePage,
  calendarDate,
  calendarMonth,
  comparePage,
  exampleHeadline,
  examplePage,
  freeToolsCopy,
  isServed,
  payAmountPage,
  SALARY_CALCULATOR_PAGE,
  studentValues,
} from "@/content/pages";
import { BOARD_PATHS, hubAnchor, SEO_PAGES_UPDATED, SEO_PATHS } from "@/content/paths";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import type { FaqItem } from "@/components/marketing/faq-list";
import type { FeatureContent } from "@/components/marketing/feature-page";
import { trackerContent } from "../[lang]/(marketing)/job-application-tracker/content";
import type { Note } from "@/components/marketing/note-rows";
import { priceCopy } from "@/components/marketing/price-copy";
import { planCopy } from "@/components/marketing/plan-features";
import { jobMatchFaq } from "../[lang]/(marketing)/job-match/faq";
import { billingFaq } from "@/components/marketing/billing-faq";
import { faqItems, freeFormats, PLAN_NAMES } from "@/components/marketing/product-copy";
import { studentsFaq } from "../[lang]/(marketing)/students/faq";
import { builderContent } from "../[lang]/(marketing)/resume-builder/content";
import { COMMON, TEMPLATES_FAQ } from "../[lang]/(marketing)/resume-templates/content";

// No live job count here: the file is built once, so it makes no claim a count could outdate.
const NO_COUNT = { open: 0, matchable: 0 };

function faqLines(items: readonly FaqItem[]): string[] {
  return items.flatMap((item) => [`### ${item.question}`, "", nodeText(item.answer), ""]);
}

function pageHeader(title: string, path: string, base: string): string[] {
  return [`## ${title}`, "", `Page: ${absoluteUrl(path, base)}`, ""];
}

function pricingLines(offer: BillingOffer, base: string): string[] {
  const { pricing } = englishMessages();
  const format = formatFor("en");
  const plans = PLAN_ORDER.filter((plan) => !isPaidPlan(plan) || offer[plan].length > 0);
  const plansText = plans.flatMap((plan) => {
    const copy = planCopy(pricing, format, plan, NO_COUNT);
    const prices = isPaidPlan(plan)
      ? offer[plan].map((interval) => priceSentence(plan, interval))
      : ["Free, with no card and no time limit."];
    return [
      `### ${PLANS[plan].name}`,
      "",
      copy.summary,
      ...prices,
      "",
      ...(copy.lead ? [copy.lead, ""] : []),
      ...copy.features.map((feature) => `- ${feature}`),
      `- ${copy.quota}`,
      "",
    ];
  });
  return [
    ...pageHeader("Pricing", ROUTES.pricing, base),
    `${englishMessages().boardPricing.lede} Prices are in US dollars, and taxes may apply.`,
    "",
    ...plansText,
    "### Billing questions",
    "",
    ...faqLines(billingFaq(pricing, format, (path) => path)).map((line) =>
      line.replace(/^### /, "#### "),
    ),
  ];
}

function noteLines(notes: readonly Note[]): string[] {
  return notes.map((note) => `- ${note.title}: ${nodeText(note.text)}`);
}

function productCopy() {
  const { product, pricing } = englishMessages();
  const format = formatFor("en");
  return { product, format, prices: priceCopy(pricing, format), href: (path: string) => path };
}

function homeLines(base: string): string[] {
  return [
    ...pageHeader(HOME_PAGE.title, HOME_PAGE.path, base),
    HOME_PAGE.description,
    "",
    ...Object.values(homeAnswers()).flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
  ];
}

function extensionLines(base: string): string[] {
  const t = englishMessages().boardExtension;
  const { match, rights, save, fill, draft, private: secret } = t.features;
  const notes = (items: readonly { title: string; text: string }[]) =>
    items.map(({ title, text }) => `- ${title}: ${text}`);
  return [
    ...pageHeader("Otto for Chrome", BOARD_PATHS.extension, base),
    `${t.lede} ${t.needs}`,
    "",
    `### ${t.how}`,
    "",
    ...notes(Object.values(t.steps)),
    "",
    `### ${t.pro}`,
    "",
    ...notes([fill, draft]),
    "",
    `### ${t.free}`,
    "",
    ...notes([match, rights, save, secret]),
    "",
    ...(CHROME_STORE_URL ? [`Install it from the Chrome Web Store: ${CHROME_STORE_URL}`, ""] : []),
  ];
}

function builderLines(base: string): string[] {
  const { product, format, prices, href } = productCopy();
  const content = builderContent(product.builder, format, href, prices);
  return [
    ...pageHeader("Resume builder", RESUME_BUILDER_PAGE.path, base),
    RESUME_BUILDER_PAGE.description,
    "",
    "### How it builds and checks a resume",
    "",
    ...noteLines(content.steps),
    "",
    "### Who it's for",
    "",
    ...noteLines(content.audiences),
    "",
    "### Resumes for jobs in India",
    "",
    ...noteLines(content.india),
    "",
    ...faqLines(content.faq),
  ];
}

function tools(): { title: string; page: SeoPage; content: FeatureContent }[] {
  const { product, format, prices } = productCopy();
  return [
    {
      title: RELATED.tracker.title,
      page: TRACKER_PAGE,
      content: trackerContent(product.tracker, format, prices),
    },
  ];
}

function toolLines(base: string): string[] {
  return tools().flatMap(({ title, page, content }) => [
    ...pageHeader(title, page.path, base),
    content.intro,
    "",
    `### ${content.featuresTitle}`,
    "",
    ...noteLines(content.features),
    "",
    "### How it works",
    "",
    ...noteLines(content.steps),
    "",
    ...faqLines(content.faq),
  ]);
}

function aboutLines(base: string): string[] {
  const t = englishMessages().about;
  const plans = { pro: PLANS.pro.name };
  const plain = (text: string) => text.replace(/<\/?link>/g, "");
  return [
    ...pageHeader("About Otto Sensei", ABOUT_PAGE.path, base),
    t.intro,
    "",
    `### ${t.does.title}`,
    "",
    ...Object.values(t.does.items).map((item) => `- ${fmt(item, plans)}`),
    "",
    `### ${t.doesnt.title}`,
    "",
    ...Object.values(t.doesnt.items).map((item) => `- ${item}`),
    "",
    `### ${t.free.title}`,
    "",
    t.free.text,
    "",
    `### ${t.paid.title}`,
    "",
    fmt(plain(t.paid.text), plans),
    "",
    `Contact: ${BRAND.supportEmail}`,
    "",
  ];
}

function studentsLines(base: string): string[] {
  const t = englishMessages().students;
  const format = formatFor("en");
  const values = { ...studentValues(), freeFormats: freeFormats(format) };
  const blurb = fmt(t.centres.blurb, {
    brand: BRAND.name,
    url: absoluteUrl(STUDENTS_PAGE.path, base),
  });
  return [
    ...pageHeader("For students and new grads", STUDENTS_PAGE.path, base),
    t.intro,
    "",
    `### ${t.toolsTitle}`,
    "",
    ...Object.values(t.tools).map((tool) => `- ${tool.title}: ${fmt(tool.text, values)}`),
    "",
    `### ${t.centres.title}`,
    "",
    fmt(t.centres.intro, { brand: BRAND.name }),
    "",
    `${t.centres.blurbTitle}: ${blurb}`,
    "",
    `Contact: ${BRAND.supportEmail}`,
    "",
    ...faqLines(studentsFaq(t.faq, format, (path) => path)),
  ];
}

function freeToolsLines(base: string): string[] {
  const t = englishMessages().freeTools;
  const tools = freeToolLinks()
    .slice(1)
    .filter((tool) => tool.path !== JOB_MATCH_PAGE.path);
  return [
    ...pageHeader("Free tools (no account)", FREE_TOOLS_PAGE.path, base),
    freeToolsCopy(t).intro,
    "",
    ...tools.flatMap((tool) => [
      `### ${tool.title}`,
      "",
      `Page: ${absoluteUrl(tool.path, base)}`,
      "",
      tool.note,
      "",
    ]),
    ...faqLines(faqItems(t.faq, t.faq, PLAN_NAMES)).map((line) => line.replace(/^### /, "#### ")),
    ...extensionLines(base),
    ...pageHeader("Otto Jobs MCP", hubAnchor("mcp"), base),
    mcpNote(base),
    "",
  ];
}

function exampleLines(example: RoleExample, base: string): string[] {
  return [
    `### ${exampleHeadline(example)}`,
    "",
    `Page: ${absoluteUrl(examplePage(example).path, base)}`,
    "",
    example.intro,
    "",
    "#### Lines that turn duties into results",
    "",
    ...example.lines.flatMap((line) => [`- Before: ${line.weak}`, `  After: ${line.strong}`]),
    "",
    "#### Skills to show",
    "",
    ...example.skills.map((group) => `- ${group.label}: ${group.items.join(", ")}`),
    `- Job titles to search: ${example.titles.join(", ")}`,
    "",
    "#### What to show",
    "",
    ...noteLines(example.tips),
    "",
    "#### Mistakes to skip",
    "",
    ...noteLines(example.mistakes),
    "",
    ...faqLines(example.faq).map((line) => line.replace(/^### /, "#### ")),
  ];
}

function examplesLines(base: string): string[] {
  return [
    ...pageHeader("Resume examples", RESUME_EXAMPLES_PAGE.path, base),
    `${RESUME_EXAMPLES_PAGE.description} The people, companies and numbers in them are made up.`,
    "",
    ...ROLE_EXAMPLES.flatMap((example) => exampleLines(example, base)),
  ];
}

function templateLines(base: string): string[] {
  return [
    ...pageHeader("Resume templates", RESUME_TEMPLATES_PAGE.path, base),
    RESUME_TEMPLATES_PAGE.description,
    "",
    ...TEMPLATE_LIST.flatMap((info) => [
      `### ${info.name} (${isProTemplate(info.id) ? PLANS.pro.name : PLANS.free.name})`,
      "",
      `Best for: ${info.bestFor}`,
      info.description,
      "",
    ]),
    "### What every format has in common",
    "",
    ...COMMON.map(({ title, text }) => `- ${title}: ${text}`),
    "",
    ...faqLines(TEMPLATES_FAQ),
  ];
}

function guideLines(guide: AtsGuide, base: string): string[] {
  const page = atsGuidePage(guide);
  return [
    `### ${guideHeadline(guide)}`,
    "",
    `Page: ${absoluteUrl(page.path, base)}`,
    "",
    guide.what,
    `How to tell a job uses ${guide.name}: ${guide.spot}`,
    "",
    ...guide.sections.flatMap((section) => [
      `#### ${section.title}`,
      "",
      ...section.notes.flatMap((note) => [
        `- ${note.fact}${note.optIn ? " (Only if the employer turns it on.)" : ""}`,
        `  What to do: ${note.todo}`,
        `  Source: ${note.source.label}, ${note.source.url}`,
      ]),
      "",
    ]),
    "#### Sources",
    "",
    ...guideSources(guide).map((source) => `- ${source.label}: ${source.url}`),
    "",
  ];
}

function atsLines(base: string): string[] {
  return [
    ...pageHeader("ATS guides", ATS_INDEX_PAGE.path, base),
    `${ATS_INDEX_PAGE.description} Updated ${calendarDate(SEO_PAGES_UPDATED)}.`,
    "",
    "### Advice for any hiring system",
    "",
    ...GENERAL_ADVICE.map((tip) => `- ${tip.title}: ${tip.text}`),
    "",
    ...INDEXED_ATS_GUIDES.flatMap((guide) => guideLines(guide, base)),
  ];
}

function worthLines({ worth }: Competitor): string[] {
  if (!worth) return [];
  return [
    `#### ${worth.title}`,
    "",
    worth.lead,
    worth.rival,
    "",
    ...worth.notes.map((note) => `- ${note.title} ${note.text}`),
    "",
  ];
}

function comparisonLines(competitor: Competitor, base: string): string[] {
  const page = comparePage(competitor);
  return [
    `### ${compareTitle(competitor)}`,
    "",
    `Page: ${absoluteUrl(page.path, base)}`,
    `${competitor.asListed ? `As listed in ${calendarMonth(competitor.checked)}` : `Checked on ${calendarDate(competitor.checked)}`}.${competitor.pricedByCountry ? ` ${competitor.name} shows each country its own prices; any here are the ones it showed in India.` : ""}`,
    "",
    ...worthLines(competitor),
    `#### Why pick ${BRAND.name}`,
    "",
    ...ottoReasons(competitor).map((note) => `- ${note.title}: ${note.text}`),
    "",
    `#### ${BRAND.shortName} and ${competitor.name}, side by side`,
    "",
    ...competitor.rows.flatMap((row) => [
      `- ${row.label}`,
      `  ${BRAND.name}: ${[row.otto.answer, row.otto.detail].filter(Boolean).join(". ")}`,
      `  ${competitor.name}: ${[row.them.answer, row.them.detail].filter(Boolean).join(". ")}`,
    ]),
    "",
    "#### Sources",
    "",
    ...compareSources(competitor).map((source) => `- ${source.label}: ${source.url}`),
    "",
  ];
}

function compareLines(base: string): string[] {
  return [
    ...pageHeader("Comparisons", COMPARE_INDEX_PAGE.path, base),
    `${COMPARE_INDEX_PAGE.description} Facts about each product come from its own website, as of ${calendarMonth(COMPETITORS_CHECKED)}; each comparison says when. Prices and plans change, so check the sources.`,
    "",
    ...COMPETITORS.flatMap((competitor) => comparisonLines(competitor, base)),
  ];
}

function articleLines(article: BlogArticle, base: string): string[] {
  const { top } = article;
  return [
    `### ${article.title}`,
    "",
    `Page: ${absoluteUrl(blogArticlePage(article).path, base)}`,
    `By the ${article.author}. Updated ${calendarDate(article.updated)}.`,
    "",
    inlineText(article.lead),
    "",
    ...(top ? [`#### ${top.title}`, "", inlineText(top.intro), "", topText(top), ""] : []),
    ...article.sections.flatMap((section) => [
      `#### ${section.title}`,
      "",
      ...section.blocks.flatMap((block) => [...blockLines(block), ""]),
    ]),
    ...article.faq.flatMap((item) => [`#### ${item.question}`, "", inlineText(item.answer), ""]),
  ];
}

function blogLines(base: string): string[] {
  return [
    ...pageHeader("Blog", BLOG_INDEX_PAGE.path, base),
    BLOG_INDEX_PAGE.description,
    "",
    ...BLOG_ARTICLES.flatMap((article) => articleLines(article, base)),
  ];
}

function hiringReportLines(base: string): string[] {
  const t = englishMessages().hiringReport;
  const keys = ["source", "startup", "window", "dedupe", "fields", "limits"] as const;
  return [
    ...pageHeader(t.crumb, SEO_PATHS.hiringReport, base),
    t.meta.descriptionNone,
    "",
    `### ${t.method.title}`,
    "",
    ...keys.flatMap((key) => [`${t.method[key].title}: ${t.method[key].text}`, ""]),
  ];
}

function payAmountLines(base: string): string[] {
  if (!isServed(SALARY_CALCULATOR_PAGE)) return [];
  const t = englishMessages().salaryCalculator;
  return PAY_AMOUNTS.flatMap((item) => {
    const page = payAmountPage(item);
    const pay = payIn(item.amount, item.period);
    const periods = PAY_PERIODS.map(
      (period) => `${t.tool.result.rows[period]} ${money(pay[period], "en", period === "hour")}`,
    ).join(", ");
    return [
      `### ${page.title}`,
      "",
      `Page: ${absoluteUrl(page.path, base)}`,
      "",
      `${amountMeta(t.amount, item, "en").answer} ${periods}. ${t.amount.basis}`,
      "",
    ];
  });
}

export function llmsFullTxt(base: string, offer: BillingOffer): string {
  return [
    `# ${BRAND.name}: full text`,
    "",
    ...productOverview(),
    "",
    ...homeLines(base),
    ...pricingLines(offer, base),
    ...pageHeader("Job match check", JOB_MATCH_PAGE.path, base),
    JOB_MATCH_PAGE.description,
    "",
    ...faqLines(jobMatchFaq(englishMessages().jobMatch.faq, formatFor("en"), (path) => path)),
    ...freeToolsLines(base),
    ...payAmountLines(base),
    ...builderLines(base),
    ...toolLines(base),
    ...studentsLines(base),
    ...aboutLines(base),
    ...examplesLines(base),
    ...templateLines(base),
    ...atsLines(base),
    ...compareLines(base),
    ...blogLines(base),
    ...hiringReportLines(base),
    "## Policies",
    "",
    ...LEGAL_LINKS.map((link) => linkLine(link, base)),
    "",
  ].join("\n");
}
