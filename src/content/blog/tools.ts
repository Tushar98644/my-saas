import { PLANS, planIncludes, type Feature } from "@/config/plans";
import blogEn from "@/data/texts/en/blog.json";
import { SEO_PATHS } from "../paths";

type BlogTool = {
  href: string;
  title: string;
  text: string;
  feature?: Feature;
};

const BLOG_TOOLS = {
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

export function blogToolIn(id: BlogToolId, words: BlogToolWords): BlogTool {
  return { ...BLOG_TOOLS[id], ...words[id] };
}

export function toolPlan(id: BlogToolId): string {
  const { feature } = blogTool(id);
  return feature && !planIncludes("free", feature) ? PLANS.pro.name : PLANS.free.name;
}
