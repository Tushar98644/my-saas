// Shared by the job list page tests: compare a rendered lean page with the live App Router page it replaced, as
// saved in src/lean/fixtures (head tags, every visible word, every same-site link).
import { expect } from "vitest";
import { unprefixedPath } from "@/i18n/pages";
import { HUB_TOOLS } from "@/lib/seo-pages/free-tools";
import { BOARD_PATHS, SEO_PATHS } from "@/lib/seo-pages/paths";
import {
  DROPPED,
  headTags,
  OLD_FOOTER_WORDS,
  ORIGIN,
  siteLinks,
  visibleText,
  words,
} from "./testing";

export type LivePage = { head: string[][]; words: string[]; links: string[] };

// "en /startup-jobs" → the locale and the address.
export function livePage(key: string): { locale: string; path: string } {
  const [locale = "en", path = "/"] = key.split(" ");
  return { locale, path };
}

// A page drawn anew keeps the head its live page had: the title, description and language links search engines know.
export function expectLiveHead(html: string, live: LivePage, label: string): void {
  const expected = live.head.filter(([name]) => !DROPPED.has(name ?? ""));
  expect(headTags(html).sort(), `${label} head`).toEqual(expected.sort());
}

// isNew names the links the page has gained on purpose since it was saved.
// Links every page's footer gained after the live pages were read: the about page (2026-12-17).
const FOOTER_ADDED = /^(?:\/[a-z-]+)?\/about$/;
// The job board's bar and footer (2026-12-19) lead to the board's pages and the students page in each language; a
// tool's page ends on three more tools.
const FRAME_ADDED = new Set<string>([
  SEO_PATHS.startupJobs,
  // English pages link the job lists (2026-12-21).
  SEO_PATHS.jobLists,
  SEO_PATHS.students,
  ...Object.values(BOARD_PATHS),
  ...HUB_TOOLS.map((tool) => tool.page.path),
]);
const inFrame = (link: string) => FRAME_ADDED.has(unprefixedPath(link));
const LOGIN = "/login";

export function expectLikeLive(
  html: string,
  live: LivePage,
  label: string,
  isNew: (path: string) => boolean = () => false,
): void {
  expectLiveHead(html, live, label);
  // The menu button's hidden label is its aria-label now.
  const labels = [...html.matchAll(/<button aria-label="?([^">]+)/g)].map(([, text]) => text);
  const lean = words(`${visibleText(html)} ${labels.join(" ")}`);
  expect(
    live.words.filter((word) => !lean.has(word) && !OLD_FOOTER_WORDS.has(word)),
    `${label} words`,
  ).toEqual([]);
  const { path } = livePage(label);
  const links = new Set(siteLinks(html, new URL(path, ORIGIN)).map((url) => url.pathname));
  expect(
    live.links.filter((link) => !links.has(link) && link !== LOGIN),
    `${label} links lost`,
  ).toEqual([]);
  expect(
    [...links].filter(
      (link) =>
        !live.links.includes(link) && !isNew(link) && !FOOTER_ADDED.test(link) && !inFrame(link),
    ),
    `${label} links added`,
  ).toEqual([]);
}

// The JSON-LD types in a lean page's head, in order.
export const jsonLdTypes = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    ([, data]) => (JSON.parse(data!) as { "@type": string })["@type"],
  );
