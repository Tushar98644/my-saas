import { canAtsReadPdf } from "./articles/can-ats-read-pdf";
import { entryLevelJobsRequiringExperience } from "./articles/entry-level-jobs-requiring-experience";
import { instantRejectionKnockoutQuestions } from "./articles/instant-rejection-knockout-questions";
import { jobApplicationTrackerGoogleSheets } from "./articles/job-application-tracker-google-sheets";
import { quantifyResumeWithoutNumbers } from "./articles/quantify-resume-without-numbers";
import { tailorResumeWithChatgpt } from "./articles/tailor-resume-with-chatgpt";
import { workdayApplicationStatus } from "./articles/workday-application-status";
import { workdayResumeAutofillNotWorking } from "./articles/workday-resume-autofill-not-working";
import { tellMeAboutYourself } from "./articles/tell-me-about-yourself";
import { applicationStatusMeanings } from "./articles/application-status-meanings";
import { followUpEmailAfterApplying } from "./articles/follow-up-email-after-applying";
import { howToFindStartupJobs } from "./articles/how-to-find-startup-jobs";
import { howToGetAJobAtAYcStartup } from "./articles/how-to-get-a-job-at-a-yc-startup";
import { howToGetPastAts } from "./articles/how-to-get-past-ats";
import { isItAGhostJob } from "./articles/is-it-a-ghost-job";
import { questionsToAskAStartupBeforeJoining } from "./articles/questions-to-ask-a-startup-before-joining";
import { resumeForAiScreening } from "./articles/resume-for-ai-screening";
import { startupVsBigCompany } from "./articles/startup-vs-big-company";
import { swipeJobApps } from "./articles/swipe-job-apps";
import { whyAmINotGettingInterviews } from "./articles/why-am-i-not-getting-interviews";
import { xyzResumeFormula } from "./articles/xyz-resume-formula";
import type { Locale } from "@/i18n/config";
import { SEO_PATHS, blogPath } from "../paths";
import { inlineText } from "./inline";
import { blogTool } from "./tools";
import { BLOG_TRANSLATIONS, translatedArticles } from "./translations";
import type { BlogArticle, BlogBlock, BlogTop } from "./types";

export type { BlogArticle, BlogBlock, BlogFaq, BlogSection, BlogTop, Inline } from "./types";
export { BLOG_AUTHOR } from "./author";

// A new article is one file in ./articles plus a line here; blog.test.ts holds each one to the same bar.
const ARTICLES: readonly BlogArticle[] = [
  tellMeAboutYourself,
  canAtsReadPdf,
  entryLevelJobsRequiringExperience,
  instantRejectionKnockoutQuestions,
  jobApplicationTrackerGoogleSheets,
  quantifyResumeWithoutNumbers,
  tailorResumeWithChatgpt,
  workdayApplicationStatus,
  workdayResumeAutofillNotWorking,
  whyAmINotGettingInterviews,
  applicationStatusMeanings,
  howToGetPastAts,
  resumeForAiScreening,
  xyzResumeFormula,
  isItAGhostJob,
  followUpEmailAfterApplying,
  howToFindStartupJobs,
  howToGetAJobAtAYcStartup,
  startupVsBigCompany,
  questionsToAskAStartupBeforeJoining,
  swipeJobApps,
];

// Newest first, then by slug, so the order never depends on the list above.
export const BLOG_ARTICLES: readonly BlogArticle[] = [...ARTICLES].sort(
  (a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug),
);

export function blogArticle(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}

// A language's articles, newest first and then in the English order (a translation of an older article sorts with it,
// not by slug): every English article, or only those translated into the language (./translations.ts).
export async function blogArticlesIn(locale: Locale): Promise<readonly BlogArticle[]> {
  if (locale === "en") return BLOG_ARTICLES;
  const order = (article: BlogArticle) =>
    BLOG_ARTICLES.findIndex((english) => english.slug === article.slug);
  return [...(await translatedArticles(locale))].sort(
    (a, b) => b.published.localeCompare(a.published) || order(a) - order(b),
  );
}

// Each translated language's blog days by path (/blog and /blog/<slug>), for the sitemap: a translation carries its
// own day, not the English article's.
export async function translatedBlogDays(): Promise<
  Partial<Record<Locale, ReadonlyMap<string, string>>>
> {
  const locales = Object.keys(BLOG_TRANSLATIONS) as Locale[];
  const lists = await Promise.all(locales.map(blogArticlesIn));
  return Object.fromEntries(
    locales.map((locale, index) => {
      const articles = lists[index] ?? [];
      const days = new Map(articles.map((article) => [blogPath(article.slug), article.updated]));
      days.set(SEO_PATHS.blog, latestBlogUpdate(articles));
      return [locale, days];
    }),
  );
}

// The blog's last change in a language: its newest article's updated day.
export function latestBlogUpdate(articles: readonly BlogArticle[] = BLOG_ARTICLES): string {
  return (
    articles
      .map((article) => article.updated)
      .sort()
      .at(-1) ?? ""
  );
}

// The article's own related slugs first, then the newest others, from the same language's articles.
export function relatedArticles(
  article: BlogArticle,
  count = 3,
  articles: readonly BlogArticle[] = BLOG_ARTICLES,
): BlogArticle[] {
  const named = article.related.flatMap(
    (slug) => articles.find((other) => other.slug === slug) ?? [],
  );
  const rest = articles.filter((other) => other.slug !== article.slug && !named.includes(other));
  return [...named, ...rest].slice(0, count);
}

// A template as plain text, the way the copy button puts it on the clipboard.
export function topText(top: BlogTop): string {
  if (top.kind === "template")
    return top.parts.map((part) => `${part.label}: ${part.text}`).join("\n\n");
  if (top.kind === "checklist") return top.items.map((item) => `- ${item}`).join("\n");
  return inlineText(top.intro);
}

// One block as plain lines, for the feed, llms-full.txt and the word count.
export function blockLines(block: BlogBlock): string[] {
  switch (block.type) {
    case "p":
    case "note":
      return [inlineText(block.text)];
    case "ul":
      return block.items.map((item) => `- ${inlineText(item)}`);
    case "ol":
      return block.items.map((item, index) => `${index + 1}. ${inlineText(item)}`);
    case "table":
      return [
        `${block.caption}:`,
        ...block.rows.map(
          (row) =>
            `- ${row.map((cell, index) => `${block.head[index]}: ${inlineText(cell)}`).join("; ")}`,
        ),
      ];
    case "example":
      return [
        `${block.title} (${block.context}): “${block.text}”`,
        `Why it works: ${inlineText(block.why)}`,
      ];
    case "tool": {
      const tool = blogTool(block.tool);
      return [`${tool.title}: ${inlineText(block.text ?? tool.text)}`];
    }
  }
}

// Every word a reader sees in the article's body, top block and questions.
export function articleWords(article: BlogArticle): string {
  return [
    article.title,
    inlineText(article.lead),
    ...(article.top
      ? [article.top.title, inlineText(article.top.intro), topText(article.top)]
      : []),
    ...article.sections.flatMap((section) => [
      section.title,
      ...section.blocks.flatMap(blockLines),
    ]),
    ...article.faq.flatMap((item) => [item.question, inlineText(item.answer)]),
  ].join("\n");
}

export function wordCount(article: BlogArticle): number {
  return articleWords(article).split(/\s+/).filter(Boolean).length;
}

// Minutes at about 230 words a minute, never less than one.
export function readingMinutes(article: BlogArticle): number {
  return Math.max(1, Math.round(wordCount(article) / 230));
}
