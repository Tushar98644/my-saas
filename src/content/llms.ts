import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import {
  applicationLimit,
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  FREE_TOOLS,
  PLANS,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import { englishMessages } from "@/i18n/messages";
import { planPrice } from "@/features/billing/lib/prices";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { absoluteUrl } from "@/lib/seo/urls";
import { ATS_GUIDES, INDEXED_ATS_GUIDES } from "./ats";
import { LANGUAGE_NAMES, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { BLOG_ARTICLES } from "./blog";
import { BLOG_TRANSLATIONS } from "./blog/translations";
import { COMPETITORS } from "./compare";
import { ROLE_EXAMPLES } from "./examples";
import { claudeCodeCommand, LOCAL_TITLE, LOCAL_TOOLS, noAccountTools } from "./free-tools";
import {
  ATS_INDEX_PAGE,
  BLOG_INDEX_PAGE,
  COMPARE_INDEX_PAGE,
  FREE_TOOLS_PAGE,
  RELATED,
  RESUME_BUILDER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESUME_TEMPLATES_PAGE,
  STUDENTS_PAGE,
  ABOUT_PAGE,
  TRACKER_PAGE,
  atsGuidePage,
  blogArticlePage,
  calendarMonth,
  comparePage,
  examplePage,
  isServed,
  payAmountPage,
  type SeoPage,
  SALARY_CALCULATOR_PAGE,
  TWO_WEEKS_NOTICE_PAGE,
} from "./pages";
import { PAY_AMOUNTS } from "@/features/salaries/lib/amounts";
import boardMeta from "@/data/texts/en/board-meta.json";
import {
  BOARD_PATHS,
  hubAnchor,
  OTTO_JOBS_MCP_PATH,
  PRODUCT_PAGES_UPDATED,
  SEO_PATHS,
} from "./paths";

export type Link = { title: string; path: string; note: string };

const freeFormats = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name).join(" and ");

export function linkLine({ title, path, note }: Link, base: string): string {
  return `- [${title}](${absoluteUrl(path, base)})${note ? `: ${note}` : ""}`;
}

function section(title: string, links: readonly Link[], base: string): string {
  return [`## ${title}`, "", ...links.map((link) => linkLine(link, base))].join("\n");
}

export const LEGAL_LINKS: readonly Link[] = [
  {
    title: "Privacy policy",
    path: ROUTES.privacy,
    note: "What is collected and where resumes are stored.",
  },
  { title: "Terms", path: ROUTES.terms, note: "Terms of service." },
  { title: "Refund policy", path: ROUTES.refunds, note: "Cancelling and refunds." },
  {
    title: "Acceptable use",
    path: ROUTES.acceptableUse,
    note: "What the service may not be used for.",
  },
];

export function freeToolLinks(): Link[] {
  const { tools } = englishMessages().freeTools;
  const listed = new Set([RESUME_TEMPLATES_PAGE.path, RESUME_EXAMPLES_PAGE.path]);
  return [
    { title: "Free tools", path: FREE_TOOLS_PAGE.path, note: FREE_TOOLS_PAGE.description },
    ...noAccountTools()
      .filter((tool) => !listed.has(tool.page.path))
      .map((tool) => ({
        title: tools[tool.id].name,
        path: tool.page.path,
        note: tool.page.description,
      })),
    ...[TWO_WEEKS_NOTICE_PAGE].filter(isServed).map((page) => ({
      title: page.title,
      path: page.path,
      note: page.description,
    })),
  ];
}

export function extensionNote(): string {
  const { chrome } = englishMessages().freeTools;
  const values = { pro: PLANS.pro.name, brand: BRAND.name };
  const install = CHROME_STORE_URL
    ? `Install it from the Chrome Web Store: ${CHROME_STORE_URL}`
    : chrome.soon;
  return [fmt(chrome.summary, values), chrome.submit, fmt(chrome.account, values), install].join(
    " ",
  );
}

export function mcpNote(base: string): string {
  const { mcp } = englishMessages().freeTools;
  const url = absoluteUrl(OTTO_JOBS_MCP_PATH, base);
  return [
    mcp.intro,
    `Server URL: ${url} (Streamable HTTP, no authentication; always use www).`,
    "Claude: claude.ai/customize/connectors, + Add, Add custom connector, paste the URL, no sign-in.",
    "ChatGPT: chatgpt.com/plugins, +, Add custom MCP server, no authentication.",
    `Claude Code: ${claudeCodeCommand(url)}.`,
    mcp.never,
  ].join(" ");
}

export function llmsTxt(base: string): string {
  const main: Link[] = [
    {
      title: "Home: every open job",
      path: ROUTES.home,
      note: boardMeta.jobs.description,
    },
    {
      title: "Pricing",
      path: ROUTES.pricing,
      note: `Pro is ${proPrices()}. Every limit of Free and Pro is written down.`,
    },
    { title: "Otto for Chrome", path: BOARD_PATHS.extension, note: extensionNote() },
    {
      title: "Jobs by role and place",
      path: SEO_PATHS.jobLists,
      note: "Open jobs by role, country, city and remote work, checked every day, with the pay, company and place of each.",
    },
    {
      title: "Companies that sponsor visas",
      path: SEO_PATHS.visaSponsors,
      note: "Whether a company has sponsored visas before, from the H-1B record in the US and the register of licensed sponsors in the UK, with its open jobs.",
    },
    {
      title: "Startup jobs",
      path: SEO_PATHS.startupJobs,
      note: "Open jobs at startups and funded companies, checked every day, by role, city, remote work and Y Combinator.",
    },
    {
      title: "Companies hiring",
      path: BOARD_PATHS.companies,
      note: boardMeta.companies.description,
    },
    { title: "Salaries", path: BOARD_PATHS.salaries, note: boardMeta.salaries.description },
    { title: "Job map", path: BOARD_PATHS.map, note: boardMeta.map.description },
    {
      title: "Resume builder",
      path: RESUME_BUILDER_PAGE.path,
      note: RESUME_BUILDER_PAGE.description,
    },
    { title: RELATED.tracker.title, path: TRACKER_PAGE.path, note: TRACKER_PAGE.description },
    {
      title: "Resume templates",
      path: RESUME_TEMPLATES_PAGE.path,
      note: RESUME_TEMPLATES_PAGE.description,
    },
    {
      title: "For students and new grads",
      path: STUDENTS_PAGE.path,
      note: STUDENTS_PAGE.description,
    },
    { title: "About Otto Sensei", path: ABOUT_PAGE.path, note: ABOUT_PAGE.description },
    {
      title: "Full text",
      path: SEO_PATHS.llmsFull,
      note: "The guides, examples, comparisons, blog articles, prices and limits from these pages, in one plain-text file.",
    },
    {
      title: "Markdown copies",
      path: "/index.md",
      note: "Add .md to the address of an English page here for its plain text, as in /pricing.md.",
    },
  ];
  const local = Object.entries(LOCAL_TOOLS).map(([locale, tools]) =>
    section(
      LOCAL_TITLE[locale as keyof typeof LOCAL_TITLE] ?? LANGUAGE_NAMES[locale as Locale],
      tools.map((tool) => ({
        title: tool.name,
        path: localizedPath(locale as Locale, tool.path),
        note: tool.text,
      })),
      base,
    ),
  );
  const bare = (page: { title: string; path: string }): Link => ({ ...page, note: "" });
  const full = ({ title, path, description }: SeoPage): Link => ({
    title,
    path,
    note: description,
  });
  const report = englishMessages().hiringReport;

  return [
    `# ${BRAND.name}`,
    "",
    ...productOverview(),
    "",
    section("Main pages", main, base),
    "",
    section("Free tools (no account)", freeToolLinks(), base),
    "",
    section("Comparisons", [COMPARE_INDEX_PAGE, ...COMPETITORS.map(comparePage)].map(full), base),
    "",
    section(
      "ATS guides",
      [ATS_INDEX_PAGE, ...INDEXED_ATS_GUIDES.map(atsGuidePage)].map(full),
      base,
    ),
    "",
    section("Blog", [BLOG_INDEX_PAGE, ...BLOG_ARTICLES.map(blogArticlePage)].map(full), base),
    "",
    section(
      "Blog in other languages",
      (Object.keys(BLOG_TRANSLATIONS) as Locale[]).map((locale) =>
        bare({ title: LANGUAGE_NAMES[locale], path: localizedPath(locale, BLOG_INDEX_PAGE.path) }),
      ),
      base,
    ),
    "",
    section(
      "Otto Jobs MCP",
      [{ title: "Otto Jobs MCP server", path: hubAnchor("mcp"), note: mcpNote(base) }],
      base,
    ),
    "",
    section(
      "Job market data",
      [
        {
          title: report.crumb,
          path: SEO_PATHS.hiringReport,
          note: `${report.meta.descriptionNone} With a CSV of every table.`,
        },
      ],
      base,
    ),
    "",
    section(
      "Resume examples",
      [full(RESUME_EXAMPLES_PAGE), ...ROLE_EXAMPLES.map((role) => bare(examplePage(role)))],
      base,
    ),
    "",
    ...local.flatMap((lines) => [lines, ""]),
    ...(isServed(SALARY_CALCULATOR_PAGE)
      ? [section("Pay amounts, before tax", PAY_AMOUNTS.map(payAmountPage).map(bare), base), ""]
      : []),
    section("Optional", LEGAL_LINKS, base),
    "",
  ].join("\n");
}

function proPrices(): string {
  return `${planPrice("pro", "week")} a week, ${planPrice("pro", "month")} a month or ${planPrice("pro", "3month")} for 3 months (${calendarMonth(PRODUCT_PAGES_UPDATED)})`;
}

export function productOverview(): string[] {
  const { from, age, free, fit } = homeAnswers();
  const { limits } = PLANS.pro;
  return [
    `> ${BRAND.name} is a job board and application assistant for job seekers. It matches open jobs to your resume every day, tailors the resume to a job and, with its Chrome extension, fills in applications on Workday, Greenhouse, Lever and Ashby. Searching for jobs, checking a resume and PDF downloads are free. Pro costs ${proPrices()}.`,
    "",
    `Otto is its otter mascot and AI helper. The site is in English, Spanish, Portuguese, French and German; resumes in English are read best.`,
    "",
    `- Jobs: ${from.a} ${age.a}`,
    `- Job matches: ${fit.a.replace("Yes. ", "")}`,
    `- Free and Pro: ${free.a}`,
    `- Tailoring: Otto rewrites a resume for one job post and shows every change. Free includes ${PLANS.free.limits.tailor} tailored resumes a month, ${PLANS.pro.name} ${limits.tailor}, with ${limits.letter} cover letters and ${limits.answer} drafted answers to application questions.`,
    `- Resume checker: free, with no account, up to ${FREE_TOOLS.check.signedOut} files a day. It shows the text hiring software reads in a file and what to fix. It gives no score; the job match check scores a resume against one job post out of 100 and shows every point.`,
    `- Resume formats: ${TEMPLATE_IDS.length}, each one column of real text. ${freeFormats} are free, and PDF downloads have no cap.`,
    `- Application tracker: the jobs you applied to, the resume you sent and a follow-up date. Free tracks ${applicationLimit("free")}, ${PLANS.pro.name} ${applicationLimit("pro")}.`,
    `- ATS guides: sourced notes on ${ATS_GUIDES.length} hiring systems, such as Greenhouse, Workday and Taleo.`,
    "",
    "What it doesn't do:",
    "",
    "- It never sends an application: you check the form and press Submit.",
    "- It doesn't invent numbers or experience. Otto uses only facts you give.",
    "- It doesn't keep uploaded files, only the text. Resumes stay in the browser unless you sign in to back them up.",
    "- It doesn't promise interviews, or that any hiring system will pass a resume.",
  ];
}

export function homeAnswers() {
  const { faq } = englishMessages().boardHome.browse;
  const say = ({ q, a }: { q: string; a: string }) => ({
    q,
    a: fmt(a, { count: FREE_JOB_MATCHES }),
  });
  return { from: say(faq.from), age: say(faq.age), free: say(faq.free), fit: say(faq.fit) };
}
