// Shared by the lean page tests: read a rendered page the way the saved live pages (src/lean/fixtures) were read.

export const ORIGIN = "https://www.ottosensei.com";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"' };
export const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot);/g, (_, name: string) => ENTITIES[name] ?? _);

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, name = "", value = ""] of tag.matchAll(/\s([a-zA-Z:-]+)(?:=("[^"]*"|[^\s>]+))?/g)) {
    found[name.toLowerCase()] = decode(value.replace(/^"|"$/g, ""));
  }
  return found;
}

// The head tags search and sharing read, as [name, value] pairs (the fixtures' shape).
export function headTags(html: string): string[][] {
  const head = html.slice(0, html.indexOf("</head>"));
  const tags: string[][] = [["title", decode(/<title>(.*?)<\/title>/.exec(head)?.[1] ?? "")]];
  for (const [tag] of head.matchAll(/<(?:meta|link)\b[^>]*>/g)) {
    const a = attributes(tag);
    if (tag.startsWith("<meta")) {
      const key = a.name ?? a.property;
      if (key && key !== "robots") tags.push([key, a.content ?? ""]);
    } else if (a.rel === "canonical") tags.push(["canonical", a.href ?? ""]);
    else if (a.rel === "alternate" && a.hreflang)
      tags.push([`alternate:${a.hreflang}`, a.href ?? ""]);
    else if (a.rel === "icon" || a.rel === "apple-touch-icon") tags.push([a.rel, a.href ?? ""]);
  }
  return tags;
}

// What the App Router pages stopped printing (page-metadata.ts, wave 0), and the copies the lean head leaves
// out: og:image:type, and Next's twitter:title and twitter:description (X reads og:* when they are missing).
export const DROPPED = new Set([
  "og:image:type",
  "og:image:width",
  "og:image:height",
  "og:image:alt",
  "og:locale:alternate",
  "twitter:title",
  "twitter:description",
  "twitter:image",
  "twitter:image:alt",
]);

export const visibleText = (html: string) =>
  decode(
    html
      .slice(html.indexOf("<body"))
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t\r\n]+/g, " "),
  ).trim();
// Split on plain spaces only, so a word joined by a no-break space (12 €) must be kept whole.
export const words = (text: string) => new Set(text.split(" ").filter(Boolean));

// Every same-site link in a page's body, resolved against the page's own address.
export function siteLinks(html: string, page: URL): URL[] {
  const body = html.slice(html.indexOf("<body"));
  return [...body.matchAll(/<a\b[^>]*?\shref=("[^"]*"|[^\s>]+)/g)]
    .map(([, href = ""]) => new URL(decode(href.replace(/^"|"$/g, "")), page))
    .filter((url) => url.origin === page.origin);
}
