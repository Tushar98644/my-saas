import { FREE_JOB_MATCHES, PLANS, TRACKER_LIMITS } from "@/config/plans";
import { planPrice } from "@/features/billing/lib/prices";
import type { Locale } from "@/i18n/config";
import { BLOG_AUTHOR } from "./author";
import type { BlogArticle } from "./types";

// What an article says about Otto's plans, written {pro} or {freeMatches} in its file, so a plan change reaches every
// article in every language.
const factsIn = (locale: Locale): Record<string, string | number> => ({
  pro: PLANS.pro.name,
  proPrice: planPrice("pro", "month"),
  proFixes: PLANS.pro.limits.fix,
  proTailored: PLANS.pro.limits.tailor,
  freeFixes: PLANS.free.limits.fix,
  freeMatches: FREE_JOB_MATCHES,
  freeTracker: TRACKER_LIMITS.free.toLocaleString(locale === "en" ? "en-US" : locale),
});

// A language's file (en.json, fr.json, …) as articles.
export function readArticles(file: unknown, locale: Locale): readonly BlogArticle[] {
  const facts = factsIn(locale);
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (_, name: string) => {
      if (!(name in facts)) throw new Error(`No fact named {${name}} for the ${locale} blog`);
      return String(facts[name]);
    });
  const articles = JSON.parse(JSON.stringify(file), (_, value: unknown) =>
    typeof value === "string" ? fill(value) : value,
  ) as Omit<BlogArticle, "author">[];
  return articles.map((article) => ({ ...article, author: BLOG_AUTHOR }));
}
