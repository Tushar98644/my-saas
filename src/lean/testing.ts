// Shared by the lean page tests: read a rendered page the way a browser or a search engine would.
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

// The head tags search and sharing read, as [name, value] pairs.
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

export const visibleText = (html: string) =>
  decode(
    html
      .slice(html.indexOf("<body"))
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t\r\n]+/g, " "),
  ).trim();

// Every same-site link in a page's body, resolved against the page's own address.
export function siteLinks(html: string, page: URL): URL[] {
  const body = html.slice(html.indexOf("<body"));
  return [...body.matchAll(/<a\b[^>]*?\shref=("[^"]*"|[^\s>]+)/g)]
    .map(([, href = ""]) => new URL(decode(href.replace(/^"|"$/g, "")), page))
    .filter((url) => url.origin === page.origin);
}

// The JSON-LD types in a page's head, in order.
export const jsonLdTypes = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    ([, data]) => (JSON.parse(data!) as { "@type": string })["@type"],
  );
