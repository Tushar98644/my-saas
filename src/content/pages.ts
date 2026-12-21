import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import blogEn from "@/i18n/messages/en/blog";
import boardMetaEn from "@/i18n/messages/en/board-meta";
import freeToolsEn from "@/i18n/messages/en/free-tools";
import aiResumeCheckEn from "@/i18n/messages/en/ai-resume-check";
import interviewEmailEn from "@/i18n/messages/en/interview-email";
import noticePeriodEn from "@/i18n/messages/en/notice-period";
import resignationLetterEn from "@/i18n/messages/en/resignation-letter";
import salaryCalculatorEn from "@/i18n/messages/en/salary-calculator";
import scamCheckEn from "@/i18n/messages/en/scam-check";
import studentsEn from "@/i18n/messages/en/students";
import aboutEn from "@/i18n/messages/en/about";
import { amountMeta } from "@/features/salaries/lib/amount-copy";
import {
  monthlyAmountsFor,
  PAY_AMOUNTS,
  type PayAmount,
  payAmountPath,
} from "@/features/salaries/lib/amounts";
import { BR_NET_SLUG } from "@/features/salaries/lib/br-net-words";
import { BR_LABOR_SLUG } from "@/features/salaries/lib/br-labor-words";
import { ES_NET_SLUG } from "@/features/salaries/lib/es-net-words";
import { MX_AGUINALDO_SLUG, MX_FINIQUITO_SLUG } from "@/features/salaries/lib/mx-labor-words";
import { MX_NET_SLUG } from "@/features/salaries/lib/mx-net-words";
import {
  IN_CHECKED,
  IN_HAND_HUB_PATH,
  IN_HUB_META,
  IN_LABOUR_CHECKED,
  IN_LABOUR_META,
  inLabourPath,
  lpaMeta,
  lpaPath,
} from "@/features/salaries/lib/in-copy";
import { IN_LABOUR_KINDS } from "@/features/salaries/lib/in-labour";
import { IN_LPAS } from "@/features/salaries/lib/in-tax";
import { FREE_JOB_MATCHES, FREE_TEMPLATES, PLANS, PRO_TRIAL, RESUME_LIMITS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { pageKey } from "@/i18n/pages";
import { planPrice, trialPrice } from "@/features/billing/lib/prices";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import {
  ATS_GUIDES,
  type AtsGuide,
  INDEXED_ATS_GUIDES,
  guideDescription,
  isIndexed,
  readsFiles,
} from "./ats";
import { BLOG_ARTICLES, type BlogArticle, latestBlogUpdate } from "./blog";
import { COMPETITORS, COMPETITORS_CHECKED, type Competitor, compareTitle } from "./compare";
import { ROLE_EXAMPLES, type RoleExample, latestExampleUpdate } from "./examples";
import {
  ABOUT_PAGE_UPDATED,
  FREE_TOOLS_UPDATED,
  PRODUCT_PAGES_UPDATED,
  SEO_PAGES_UPDATED,
  SEO_PATHS,
  STUDENTS_PAGE_UPDATED,
  atsPath,
  blogPath,
  comparePath,
  examplePath,
} from "./paths";

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  lastModified: string;
  // Set when the title already names the brand, so the root template adds nothing.
  absoluteTitle?: boolean;
  noindex?: boolean;
};

const freeFormats = FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name).join(" and ");

const competitorNames = (() => {
  const names = COMPETITORS.map((competitor) => competitor.name);
  const last = names.pop() ?? "";
  return names.length ? `${names.join(", ")} and ${last}` : last;
})();

const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function calendarDate(day: string): string {
  return longDate.format(new Date(`${day}T00:00:00Z`));
}

const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function calendarMonth(day: string): string {
  return monthYear.format(new Date(`${day}T00:00:00Z`));
}

// The same dates in a page's language; English keeps the formatters above.
export function calendarDateIn(format: Format, day: string): string {
  if (format.locale === "en") return calendarDate(day);
  return format.date(new Date(`${day}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" });
}

export function calendarMonthIn(format: Format, day: string): string {
  if (format.locale === "en") return calendarMonth(day);
  return format.date(new Date(`${day}T00:00:00Z`), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// A title too long for a search result keeps its keywords and drops the brand.
export function fitTitle(title: string): Pick<SeoPage, "title" | "absoluteTitle"> {
  return `${title}${TITLE_SUFFIX}`.length <= SEO_LIMITS.title
    ? { title }
    : { title, absoluteTitle: true };
}

export const HOME_PAGE: SeoPage = {
  path: ROUTES.home,
  ...boardMetaEn.jobs,
  lastModified: PRODUCT_PAGES_UPDATED,
};

export function pricingPage(trial: boolean): SeoPage {
  const { free, pro } = PLANS;
  const close = trial
    ? `Try ${pro.name} ${PRO_TRIAL.days} days for ${trialPrice()}.`
    : "Cancel anytime.";
  return {
    path: ROUTES.pricing,
    title: `Pricing and plans: ${free.name} and ${pro.name}`,
    description: `Free shows your closest job matches. ${pro.name} from ${planPrice("pro", "week")}: every match, every apply link, saved jobs and Fill with Otto on job forms. ${close}`,
    lastModified: PRODUCT_PAGES_UPDATED,
  };
}

export const JOB_MATCH_PAGE: SeoPage = {
  path: SEO_PATHS.jobMatch,
  title: "Free resume checker with job description",
  description:
    "Free resume checker with a job description: paste your resume and a job post or its link to see which skills it names, which you show and what's missing.",
  lastModified: PRODUCT_PAGES_UPDATED,
};

export const RESUME_TEMPLATES_PAGE: SeoPage = {
  path: SEO_PATHS.resumeTemplates,
  title: `ATS resume templates: ${TEMPLATE_IDS.length} formats, ${FREE_TEMPLATES.length} free`,
  description: `${TEMPLATE_IDS.length} resume templates, each one column of real text, tested by reading the PDF back. ${freeFormats} are free to download as PDFs; ${TEMPLATE_IDS.length - FREE_TEMPLATES.length} more come with ${PLANS.pro.name}.`,
  lastModified: SEO_PAGES_UPDATED,
};

export const ATS_INDEX_PAGE: SeoPage = {
  path: SEO_PATHS.ats,
  title: "ATS guides: how hiring software reads resumes",
  description: `How ${ATS_GUIDES.length} applicant tracking systems, from Greenhouse and Workday to Taleo, read resumes, screen applicants and rank them with AI. Each note links its source.`,
  lastModified: SEO_PAGES_UPDATED,
};

export const COMPARE_INDEX_PAGE: SeoPage = {
  path: SEO_PATHS.compare,
  title: `${BRAND.name} compared with ${COMPETITORS.length} resume and job search tools`,
  absoluteTitle: true,
  description: `Fair, sourced comparisons of ${BRAND.name} with ${COMPETITORS.length} resume and job search tools, like Jobscan, Teal, Simplify and Huntr: strengths and what plans include.`,
  lastModified: COMPETITORS_CHECKED,
};

export const RESUME_BUILDER_PAGE: SeoPage = {
  path: SEO_PATHS.resumeBuilder,
  title: "Free resume builder with AI and ATS checks",
  description: `Build your resume free: start from scratch or a file, see the text hiring software reads, fix weak lines with ${BRAND.mascotName}'s AI help and download a clean PDF.`,
  lastModified: PRODUCT_PAGES_UPDATED,
};

export const TRACKER_PAGE: SeoPage = {
  path: SEO_PATHS.applicationTracker,
  ...fitTitle("Job application tracker with reminders"),
  description: `Track every job application on one board, with the resume you sent, follow-up reminders and interview dates. See which resume gets you interviews.`,
  lastModified: PRODUCT_PAGES_UPDATED,
};

// The pages for Otto's tools, in the order the footer and llms.txt list them.
export const TOOL_PAGES: readonly SeoPage[] = [TRACKER_PAGE];

export const RESUME_CHECKER_PAGE: SeoPage = {
  path: SEO_PATHS.resumeChecker,
  title: "Free ATS resume checker, no sign-up",
  description:
    "Free ATS resume checker, no sign-up: upload a PDF or Word resume to see the text hiring software pulls from it and which file checks pass or fail.",
  lastModified: FREE_TOOLS_UPDATED,
};

export const BULLET_CHECKER_PAGE: SeoPage = {
  path: SEO_PATHS.bulletChecker,
  title: "Free resume bullet point checker",
  description:
    "Paste your resume lines and see which start weak, miss a number or a result, use passive voice or lean on stock phrases. Free, in your browser, no sign-in.",
  lastModified: FREE_TOOLS_UPDATED,
};

export const AI_RESUME_CHECK_PAGE: SeoPage = {
  path: SEO_PATHS.aiResumeCheck,
  title: aiResumeCheckEn.meta.title,
  description: aiResumeCheckEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const SALARY_CALCULATOR_PAGE: SeoPage = {
  path: SEO_PATHS.salaryCalculator,
  title: salaryCalculatorEn.meta.title,
  description: salaryCalculatorEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const RESIGNATION_LETTER_PAGE: SeoPage = {
  path: SEO_PATHS.resignationLetter,
  title: resignationLetterEn.meta.title,
  description: resignationLetterEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const SCAM_CHECK_PAGE: SeoPage = {
  path: SEO_PATHS.scamCheck,
  title: scamCheckEn.meta.title,
  description: scamCheckEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

// The resignation tool again, for the US search "two weeks notice letter", with the last day set two weeks out.
export const TWO_WEEKS_NOTICE_PAGE: SeoPage = {
  path: SEO_PATHS.twoWeeksNotice,
  title: resignationLetterEn.twoWeeks.meta.title,
  description: resignationLetterEn.twoWeeks.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const INTERVIEW_EMAIL_PAGE: SeoPage = {
  path: SEO_PATHS.interviewEmail,
  title: interviewEmailEn.meta.title,
  description: interviewEmailEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const NOTICE_PERIOD_PAGE: SeoPage = {
  path: SEO_PATHS.noticePeriod,
  title: noticePeriodEn.meta.title,
  description: noticePeriodEn.meta.description,
  lastModified: FREE_TOOLS_UPDATED,
};

export const JOB_POST_CHECKER_PAGE: SeoPage = {
  path: SEO_PATHS.jobPostChecker,
  ...fitTitle("Free job post checker: compare with similar open jobs"),
  description:
    "Paste a job post to see how its years of experience and skills compare with similar open jobs at the same level. Counts from live posts. Free, no sign-in.",
  lastModified: FREE_TOOLS_UPDATED,
};

export const HIRING_SIGNALS_PAGE: SeoPage = {
  path: SEO_PATHS.hiringSignals,
  ...fitTitle("Hiring signals: which companies are hiring for a role"),
  description:
    "See which companies are hiring for a role or skill right now, counted from their own careers pages, or ask Claude or ChatGPT through Otto Jobs. Free.",
  lastModified: FREE_TOOLS_UPDATED,
};

// The numbers the students page names (src/i18n/messages/en/students.ts), all from the Free plan's config.
export function studentValues(number: (value: number) => string = String) {
  return {
    matches: number(FREE_JOB_MATCHES),
    tailor: number(PLANS.free.limits.tailor),
    fix: number(PLANS.free.limits.fix),
    resumes: number(RESUME_LIMITS.free),
    pro: PLANS.pro.name,
    brand: BRAND.name,
  };
}

// For students and new grads, and the career centres that link them to Otto: the Free plan only.
export const STUDENTS_PAGE: SeoPage = {
  path: SEO_PATHS.students,
  ...fitTitle(studentsEn.meta.title),
  description: fmt(studentsEn.meta.description, studentValues()),
  lastModified: STUDENTS_PAGE_UPDATED,
};

// Who makes Otto, what it does and never does, and how it's paid for (src/i18n/messages/en/about.ts).
export const ABOUT_PAGE: SeoPage = {
  path: SEO_PATHS.about,
  ...fitTitle(aboutEn.meta.title),
  description: fmt(aboutEn.meta.description, { pro: PLANS.pro.name }),
  lastModified: ABOUT_PAGE_UPDATED,
};

// A page another branch builds is listed only once src/i18n/pages.ts serves its path, so nothing links to a 404.
export function isServed(page: Pick<SeoPage, "path">): boolean {
  return pageKey(page.path) !== null;
}

// The hub's full intro and description name the resume and bullet checkers, so the base copy stands in until both are served.
export function freeToolsCopy(
  t: Pick<Messages["freeTools"], "meta" | "intro" | "baseIntro">,
  served: (page: SeoPage) => boolean = isServed,
): { description: string; intro: string } {
  return [RESUME_CHECKER_PAGE, BULLET_CHECKER_PAGE].every(served)
    ? { description: t.meta.description, intro: t.intro }
    : { description: t.meta.baseDescription, intro: t.baseIntro };
}

export const FREE_TOOLS_PAGE: SeoPage = {
  path: SEO_PATHS.freeTools,
  title: freeToolsEn.meta.title,
  description: freeToolsCopy(freeToolsEn).description,
  lastModified: FREE_TOOLS_UPDATED,
};

// The free tool pages under the hub, in the order the hub and llms.txt list them.
export const FREE_TOOL_PAGES: readonly SeoPage[] = [
  RESUME_CHECKER_PAGE,
  BULLET_CHECKER_PAGE,
  AI_RESUME_CHECK_PAGE,
  SALARY_CALCULATOR_PAGE,
  RESIGNATION_LETTER_PAGE,
  TWO_WEEKS_NOTICE_PAGE,
  NOTICE_PERIOD_PAGE,
  INTERVIEW_EMAIL_PAGE,
  SCAM_CHECK_PAGE,
  JOB_POST_CHECKER_PAGE,
  HIRING_SIGNALS_PAGE,
];

// The year a searcher sees in a title says the advice is current; it follows the examples' own dates.
export const EXAMPLES_YEAR = latestExampleUpdate().slice(0, 4);

export const RESUME_EXAMPLES_PAGE: SeoPage = {
  path: SEO_PATHS.resumeExamples,
  title: `${ROLE_EXAMPLES.length} resume examples for ${EXAMPLES_YEAR}, by job`,
  description: `${ROLE_EXAMPLES.length} full resume examples, from registered nurse and teacher to software engineer, sales and the trades, each with stronger lines, skills and mistakes.`,
  lastModified: latestExampleUpdate(),
};

export function exampleHeadline(example: Pick<RoleExample, "role">): string {
  return `${example.role} resume example`;
}

export function examplePage(example: RoleExample): SeoPage {
  const long = `${exampleHeadline(example)} (${EXAMPLES_YEAR}): skills and tips`;
  return {
    path: examplePath(example.slug),
    ...fitTitle(
      long.length <= SEO_LIMITS.title ? long : `${exampleHeadline(example)} (${EXAMPLES_YEAR})`,
    ),
    description: example.description,
    lastModified: example.updated,
  };
}

export function payAmountPage(item: PayAmount): SeoPage {
  const { title, absoluteTitle, description } = amountMeta(salaryCalculatorEn.amount, item, "en");
  return {
    path: payAmountPath(item.slug),
    title,
    ...(absoluteTitle ? { absoluteTitle } : {}),
    description,
    lastModified: FREE_TOOLS_UPDATED,
  };
}

// The salary pages in one language alone, for the sitemap: the monthly amounts of the languages paid by the
// month, Brazil's 42-hour week guide (src/lean/pages/salary-week.tsx) and its salário líquido calculator
// (src/lean/pages/salary-net.tsx). They have no English page.
export function ownLanguagePayPages(): { locale: Locale; path: string; lastModified: string }[] {
  if (!isServed(SALARY_CALCULATOR_PAGE)) return [];
  const months = ENABLED_LOCALES.flatMap((locale) =>
    monthlyAmountsFor(locale).map((item) => ({ locale, path: payAmountPath(item.slug) })),
  );
  // With the five labour calculators (src/lean/pages/salary-br-labor.tsx).
  const brazil = ["jornada-42-horas", BR_NET_SLUG, ...Object.values(BR_LABOR_SLUG)].map((slug) => ({
    locale: "pt-BR" as const,
    path: payAmountPath(slug),
  }));
  // Spain's and Mexico's sueldo neto calculators (src/lean/pages/salary-es-net.tsx, salary-mx-net.tsx) and Mexico's
  // finiquito and aguinaldo calculators (salary-mx-labor.tsx), in Spanish.
  const spanish = [ES_NET_SLUG, MX_NET_SLUG, MX_FINIQUITO_SLUG, MX_AGUINALDO_SLUG].map((slug) => ({
    locale: "es" as const,
    path: payAmountPath(slug),
  }));
  const own = [...months, ...brazil, ...spanish].map((page) => ({
    ...page,
    lastModified: FREE_TOOLS_UPDATED,
  }));
  // India's in-hand salary pages, in English alone: no other language has them, so no alternates.
  const india = inHandPages().map(({ path, lastModified }) => ({
    locale: "en" as const,
    path,
    lastModified,
  }));
  return [...own, ...india];
}

// India's in-hand salary calculator and one page per CTC (src/lean/pages/salary-lpa.tsx), and its gratuity, salary
// hike and leave encashment calculators (src/lean/pages/salary-in-labour.tsx), English only. Not in
// seoPages(): every language publishes the salary calculator's address, so the sitemap would list 404s.
export const IN_HAND_HUB_PAGE: SeoPage = {
  path: IN_HAND_HUB_PATH,
  title: IN_HUB_META.title,
  description: IN_HUB_META.description,
  lastModified: IN_CHECKED,
};

export function inHandPages(): SeoPage[] {
  if (!isServed(SALARY_CALCULATOR_PAGE)) return [];
  return [
    IN_HAND_HUB_PAGE,
    ...IN_LPAS.map((lpa) => {
      const { title, description } = lpaMeta(lpa);
      return { path: lpaPath(lpa), title, description, lastModified: IN_CHECKED };
    }),
    ...IN_LABOUR_KINDS.map((kind) => ({
      path: inLabourPath(kind),
      title: IN_LABOUR_META[kind].title,
      description: IN_LABOUR_META[kind].description,
      lastModified: IN_LABOUR_CHECKED,
    })),
  ];
}

export function atsGuidePage(guide: AtsGuide): SeoPage {
  return {
    path: atsPath(guide.id),
    ...fitTitle(
      readsFiles(guide)
        ? `How the ${guide.name} ATS works and reads your resume`
        : `How the ${guide.name} ATS works with your application`,
    ),
    description: guideDescription(guide),
    lastModified: SEO_PAGES_UPDATED,
    noindex: !isIndexed(guide),
  };
}

export function comparePage(competitor: Competitor): SeoPage {
  return {
    path: comparePath(competitor.slug),
    title:
      competitor.search?.title ??
      `${competitor.name} alternative: ${compareTitle(competitor)} compared`,
    absoluteTitle: true,
    description:
      competitor.search?.description ??
      `${compareTitle(competitor)}: what each does well, what the free and paid plans include, and where they differ. Sourced from each product's own pages.`,
    lastModified: competitor.checked,
  };
}

// The blog's index in English; blogIndexPage() words it in another language from the same message.
export const BLOG_INDEX_PAGE: SeoPage = {
  path: SEO_PATHS.blog,
  title: blogEn.meta.title,
  description: blogEn.meta.description.replace("{brand}", BRAND.name),
  lastModified: latestBlogUpdate(),
};

// The index in a language, from its blog words and its own articles.
export function blogIndexPage(
  meta: { title: string; description: string },
  articles: readonly BlogArticle[],
): SeoPage {
  return {
    path: SEO_PATHS.blog,
    ...fitTitle(meta.title),
    description: meta.description.replace("{brand}", BRAND.name),
    lastModified: latestBlogUpdate(articles),
  };
}

export function blogArticlePage(article: BlogArticle): SeoPage {
  return {
    path: blogPath(article.slug),
    ...fitTitle(article.title),
    description: article.description,
    lastModified: article.updated,
  };
}

// The pages search engines should index, for the sitemap and llms.txt.
export function seoPages(): SeoPage[] {
  return [
    RESUME_BUILDER_PAGE,
    ...TOOL_PAGES,
    FREE_TOOLS_PAGE,
    ...FREE_TOOL_PAGES.filter(isServed),
    ...(isServed(SALARY_CALCULATOR_PAGE) ? PAY_AMOUNTS.map(payAmountPage) : []),
    STUDENTS_PAGE,
    ABOUT_PAGE,
    RESUME_EXAMPLES_PAGE,
    ...ROLE_EXAMPLES.map(examplePage),
    RESUME_TEMPLATES_PAGE,
    ATS_INDEX_PAGE,
    ...INDEXED_ATS_GUIDES.map(atsGuidePage),
    COMPARE_INDEX_PAGE,
    ...COMPETITORS.map(comparePage),
    BLOG_INDEX_PAGE,
    ...BLOG_ARTICLES.map(blogArticlePage),
  ];
}

export type RelatedLink = { href: string; title: string; text: string };

export const RELATED: Record<
  "builder" | "examples" | "jobMatch" | "templates" | "ats" | "compare" | "pricing" | "tracker",
  RelatedLink
> = {
  builder: {
    href: RESUME_BUILDER_PAGE.path,
    title: "Resume builder",
    text: "How Otto builds and checks a resume, what's free, and what Pro adds.",
  },
  examples: {
    href: RESUME_EXAMPLES_PAGE.path,
    title: "Resume examples",
    text: `${ROLE_EXAMPLES.length} full examples by job, each with stronger lines, skills and common mistakes.`,
  },
  jobMatch: {
    href: JOB_MATCH_PAGE.path,
    title: "Job match check",
    text: "Paste your resume and a job post to see which of its skills you show. Free, no sign-in.",
  },
  templates: {
    href: RESUME_TEMPLATES_PAGE.path,
    title: "Resume templates",
    text: `${TEMPLATE_IDS.length} formats, each one column of real text. ${freeFormats} are free.`,
  },
  ats: {
    href: ATS_INDEX_PAGE.path,
    title: "ATS guides",
    text: `Sourced notes on ${ATS_GUIDES.length} hiring systems: how they read files, screen applicants and rank them with AI.`,
  },
  compare: {
    href: COMPARE_INDEX_PAGE.path,
    title: "Compare Otto Sensei",
    text: `How Otto differs from ${competitorNames}, from each product's own pages.`,
  },
  pricing: {
    href: ROUTES.pricing,
    title: "Pricing",
    text: "What's free, and what Pro adds.",
  },

  tracker: {
    href: TRACKER_PAGE.path,
    title: "Job application tracker",
    text: "Your applications on one board, with the resume you sent, follow-up reminders and interview dates.",
  },
};
