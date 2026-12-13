// Shared by the lean guide page tests (resume examples, comparisons, ATS guides): read links and text the way a
// visitor does, and hold every page to the live page's rules.
import { expect } from "vitest";
import { decode, visibleText } from "../testing";

export const text = (html: string) => visibleText(`<body>${html}`);

type Node = Record<string, unknown>;
export const nodesOf = (html: string): Node[] =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    ([, data]) => JSON.parse(data!) as Node,
  );

// Every link: its address, its visible label and its whole start tag.
export function anchors(html: string): { href: string; label: string; tag: string }[] {
  return [...html.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/g)].map(([, tag = "", inner = ""]) => ({
    tag,
    href: decode(/\shref=("[^"]*"|[^\s>]+)/.exec(tag)?.[1]?.replace(/^"|"$/g, "") ?? ""),
    label: text(inner),
  }));
}

// One h1, breadcrumbs, and every outside link opens a new tab without handing over the page.
export function checkPage(html: string): void {
  expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
  expect(html).toContain('"@type":"BreadcrumbList"');
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  for (const { href, tag } of anchors(main)) {
    if (!href.startsWith("https://")) continue;
    expect(tag, href).toContain("target=_blank");
    expect(tag, href).toContain('rel="noopener noreferrer"');
  }
}
