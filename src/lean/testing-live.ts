// Shared by the job list page tests: compare a rendered lean page with the live App Router page it replaced, as
// saved in src/lean/fixtures (head tags, every visible word, every same-site link).
import { expect } from "vitest";
import { DROPPED, headTags, ORIGIN, siteLinks, visibleText, words } from "./testing";

export type LivePage = { head: string[][]; words: string[]; links: string[] };

// "en /startup-jobs" → the locale and the address.
export function livePage(key: string): { locale: string; path: string } {
  const [locale = "en", path = "/"] = key.split(" ");
  return { locale, path };
}

// isNew names the links the page has gained on purpose since it was saved (the companies hub's A to Z letters).
export function expectLikeLive(
  html: string,
  live: LivePage,
  label: string,
  isNew: (path: string) => boolean = () => false,
): void {
  const expected = live.head.filter(([name]) => !DROPPED.has(name ?? ""));
  expect(headTags(html).sort(), `${label} head`).toEqual(expected.sort());
  // The menu button's hidden label is its aria-label now.
  const labels = [...html.matchAll(/<button aria-label="?([^">]+)/g)].map(([, text]) => text);
  const lean = words(`${visibleText(html)} ${labels.join(" ")}`);
  expect(
    live.words.filter((word) => !lean.has(word)),
    `${label} words`,
  ).toEqual([]);
  const { path } = livePage(label);
  const links = new Set(siteLinks(html, new URL(path, ORIGIN)).map((url) => url.pathname));
  expect(
    live.links.filter((link) => !links.has(link)),
    `${label} links lost`,
  ).toEqual([]);
  expect(
    [...links].filter((link) => !live.links.includes(link) && !isNew(link)),
    `${label} links added`,
  ).toEqual([]);
}

// The JSON-LD types in a lean page's head, in order.
export const jsonLdTypes = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    ([, data]) => (JSON.parse(data!) as { "@type": string })["@type"],
  );
