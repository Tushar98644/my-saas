import type { HiringSystemId } from "@/features/jobs/lib/ats/types";

export const SEO_PATHS = {
  resumeBuilder: "/resume-builder",
  resumeExamples: "/resume-examples",
  resumeTemplates: "/resume-templates",
  ats: "/ats",
  compare: "/compare",
  jobMatch: "/job-match",
  applicationTracker: "/job-application-tracker",
  freeTools: "/free-tools",
  resumeChecker: "/resume-checker",
  bulletChecker: "/resume-bullet-checker",
  salaryCalculator: "/salary-to-hourly-calculator",
  resignationLetter: "/resignation-letter-generator",
  twoWeeksNotice: "/two-weeks-notice-letter",
  aiResumeCheck: "/does-my-resume-sound-like-ai",
  scamCheck: "/is-this-job-a-scam",
  interviewEmail: "/interview-thank-you-email",
  noticePeriod: "/notice-period-calculator",
  jobPostChecker: "/job-post-checker",
  hiringSignals: "/hiring-signals",
  blog: "/blog",
  // English only (src/features/jobs/lib/lists).
  jobLists: "/jobs",
  startupJobs: "/startup-jobs",
  companies: "/companies",
  hiringReport: "/startup-hiring-report",
  students: "/students",
  about: "/about",
  llms: "/llms.txt",
  llmsFull: "/llms-full.txt",
} as const;

// The job board's pages. Jobs is the home page.
export const BOARD_PATHS = {
  jobs: "/",
  companies: "/companies",
  // One company for people browsing the board; search engines read /companies/<slug>.
  company: "/company",
  map: "/map",
  salaries: "/salaries",
  extension: "/chrome-extension",
  tools: "/free-tools",
  pricing: "/pricing",
  signIn: "/login",
} as const;

// Served outside [lang] (src/app/blog/rss.xml), so src/proxy.ts never rewrites it.
export const BLOG_FEED_PATH = "/blog/rss.xml";

// The Otto Jobs MCP server (docs/mcp.md); clients need the www origin, since they may not follow redirects.
export const OTTO_JOBS_MCP_PATH = "/api/mcp";

// /job-match?job=<link> opens the check with that job post read.
export const JOB_MATCH_PARAM = "job";

// Bump when the guide, template or comparison pages change in substance.
export const SEO_PAGES_UPDATED = "2026-11-21";

// Bump when the home, pricing, job match, resume builder or other product pages change in substance.
export const PRODUCT_PAGES_UPDATED = "2026-12-19";

// Bump when the students page (/students) changes in substance.
export const STUDENTS_PAGE_UPDATED = "2026-12-17";

// Bump when the about page (/about) changes in substance.
export const ABOUT_PAGE_UPDATED = "2026-12-17";

// Bump when the free tools hub or the free tool pages change in substance.
export const FREE_TOOLS_UPDATED = "2026-12-19";

export function atsPath(id: HiringSystemId): string {
  return `${SEO_PATHS.ats}/${id}`;
}

export function comparePath(slug: string): string {
  return `${SEO_PATHS.compare}/${slug}`;
}

export function examplePath(slug: string): string {
  return `${SEO_PATHS.resumeExamples}/${slug}`;
}

export function blogPath(slug: string): string {
  return `${SEO_PATHS.blog}/${slug}`;
}

// The hiring report's tables as CSV, served beside the page in English only.
export const HIRING_REPORT_CSV_PATH = "/startup-hiring-report/data.csv";

export const startupFacetPath = (slug: string): string => `${SEO_PATHS.startupJobs}/${slug}`;

export const companyPath = (slug: string): string => `${SEO_PATHS.companies}/${slug}`;

// The board's own view of any company, for one with no page of its own (kept.ts). Never in search results.
export const companyViewPath = (slug: string): string => `/company/${slug}`;

// The A to Z company directory, a page per first letter ("0-9" for digits), and each hiring system's companies:
// a level below the company pages (/companies/<slug>), so no company's slug can ever take their address.
export const companyLetterPath = (letter: string): string => `${SEO_PATHS.companies}/a-z/${letter}`;

export const systemCompaniesPath = (system: string): string =>
  `${SEO_PATHS.companies}/ats/${system}`;

// The free tools page's part about Otto Jobs for AI apps. Here, not in free-tools.ts: the footer of every page links it.
export const HUB_ANCHORS = { mcp: "mcp" } as const;

export function hubAnchor(anchor: keyof typeof HUB_ANCHORS): string {
  return `${SEO_PATHS.freeTools}#${HUB_ANCHORS[anchor]}`;
}
