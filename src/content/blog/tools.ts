import { PLANS, planIncludes, type Feature } from "@/config/plans";
import blogEn from "@/i18n/messages/en/blog";
import { SEO_PATHS } from "../paths";

type BlogTool = {
  href: string;
  title: string;
  text: string;
  // The plan feature a Pro tool spends; free tools have none.
  feature?: Feature;
};

// Otto's tools an article can point to, each described only by what its own page says it does; the words are the blog
// namespace's (src/i18n/messages/<locale>/blog.ts), so a translated article's cards read in its language.
export const BLOG_TOOLS = {
  resumeChecker: { href: SEO_PATHS.resumeChecker, ...blogEn.tools.resumeChecker },
  jobMatch: { href: SEO_PATHS.jobMatch, ...blogEn.tools.jobMatch },
  bulletChecker: { href: SEO_PATHS.bulletChecker, ...blogEn.tools.bulletChecker },
  aiResumeCheck: { href: SEO_PATHS.aiResumeCheck, ...blogEn.tools.aiResumeCheck },
  scamCheck: { href: SEO_PATHS.scamCheck, ...blogEn.tools.scamCheck },
} as const satisfies Record<string, BlogTool>;

export type BlogToolId = keyof typeof BLOG_TOOLS;

export function blogTool(id: BlogToolId): BlogTool {
  return BLOG_TOOLS[id];
}

export type BlogToolWords = Record<BlogToolId, { title: string; text: string }>;

// The tool in a language: its page and plan, with that language's title and text.
export function blogToolIn(id: BlogToolId, words: BlogToolWords): BlogTool {
  return { ...BLOG_TOOLS[id], ...words[id] };
}

// "Free", or the plan a tool comes with, from the plan config.
export function toolPlan(id: BlogToolId): string {
  const { feature } = blogTool(id);
  return feature && !planIncludes("free", feature) ? PLANS.pro.name : PLANS.free.name;
}
