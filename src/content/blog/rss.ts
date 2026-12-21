import { BRAND } from "@/config/brand";
import { absoluteUrl } from "@/lib/seo/urls";
import { BLOG_FEED_PATH, SEO_PATHS, blogPath } from "../paths";
import { BLOG_ARTICLES, latestBlogUpdate } from "./index";

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => XML_ESCAPES[char] ?? char);
}

// RSS wants RFC 822 dates; a calendar day is read as midnight UTC.
export function rssDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toUTCString();
}

export const BLOG_FEED_TITLE = `${BRAND.name} blog`;

// The blog as RSS 2.0, newest article first.
export function blogRss(base: string): string {
  const home = absoluteUrl(SEO_PATHS.blog, base);
  const items = BLOG_ARTICLES.map((article) => {
    const url = absoluteUrl(blogPath(article.slug), base);
    return [
      "    <item>",
      `      <title>${escapeXml(article.title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      `      <pubDate>${rssDate(article.published)}</pubDate>`,
      `      <dc:creator>${escapeXml(article.author)}</dc:creator>`,
      `      <category>${escapeXml(article.topic)}</category>`,
      `      <description>${escapeXml(article.description)}</description>`,
      "    </item>",
    ].join("\n");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${escapeXml(BLOG_FEED_TITLE)}</title>`,
    `    <link>${escapeXml(home)}</link>`,
    `    <atom:link href="${escapeXml(absoluteUrl(BLOG_FEED_PATH, base))}" rel="self" type="application/rss+xml"/>`,
    `    <description>${escapeXml(`Practical job search guides from the ${BRAND.name} team.`)}</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${rssDate(latestBlogUpdate())}</lastBuildDate>`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
