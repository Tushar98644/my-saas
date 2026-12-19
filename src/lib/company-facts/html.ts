// A small, forgiving HTML reader: enough of a tree to tell which text sits in the same card. Scripts and styles are
// dropped, except JSON-LD, which is kept apart.

export type El = { tag: string; attrs: string; parent: El | null; kids: (El | Text)[] };
export type Text = { text: string; parent: El };
export type Doc = {
  root: El;
  texts: Text[];
  links: { href: string; el: El }[];
  jsonLd: unknown[];
  head: string;
};

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const CLOSES_P = new Set(
  "p div ul ol li h1 h2 h3 h4 h5 h6 section article header footer table figure".split(" "),
);
const ENTITY: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  eacute: "é",
  egrave: "è",
  uuml: "ü",
  ouml: "ö",
  auml: "ä",
  szlig: "ß",
  ccedil: "ç",
  ntilde: "ñ",
};

export function decode(text: string): string {
  return text.replace(
    /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi,
    (all, dec, hex, name) => {
      if (name) return ENTITY[name as string] ?? ENTITY[(name as string).toLowerCase()] ?? all;
      const code = dec ? Number(dec) : parseInt(hex as string, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    },
  );
}

export function attr(attrs: string, name: string): string {
  const match = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
    "i",
  ).exec(attrs);
  return decode(match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
}

export function parseHtml(html: string): Doc {
  const root: El = { tag: "#root", attrs: "", parent: null, kids: [] };
  const doc: Doc = { root, texts: [], links: [], jsonLd: [], head: html.slice(0, 200_000) };
  let at: El = root;
  const token =
    /<!--[\s\S]*?-->|<(script|style|noscript|template|svg)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>|([^<]+)|</gi;
  for (const match of html.matchAll(token)) {
    if (match[1]) {
      if (/^script$/i.test(match[1]) && /application\/ld\+json/i.test(match[2]!))
        try {
          doc.jsonLd.push(JSON.parse(match[3]!));
        } catch {
          // Broken JSON-LD says nothing.
        }
      continue;
    }
    if (match[7] !== undefined) {
      const text = decode(match[7])
        .replace(/[\s\u200b]+/g, " ")
        .trim();
      if (!text) continue;
      const node: Text = { text, parent: at };
      at.kids.push(node);
      doc.texts.push(node);
      continue;
    }
    const tag = match[5]?.toLowerCase();
    if (!tag) continue;
    if (match[4]) {
      for (let el: El | null = at; el && el !== root; el = el.parent)
        if (el.tag === tag) {
          at = el.parent!;
          break;
        }
      continue;
    }
    if ((CLOSES_P.has(tag) && at.tag === "p") || (tag === "li" && at.tag === "li")) at = at.parent!;
    const el: El = { tag, attrs: match[6] ?? "", parent: at, kids: [] };
    at.kids.push(el);
    if (tag === "a") doc.links.push({ href: attr(el.attrs, "href"), el });
    if (!VOID.has(tag) && !/\/\s*$/.test(el.attrs)) at = el;
  }
  return doc;
}

export const inside = (node: El | Text, el: El): boolean => {
  let up: El | null = "tag" in node ? node : node.parent;
  while (up && up !== el) up = up.parent;
  return up === el;
};

export function metaContent(doc: Doc, name: string): string {
  for (const match of doc.head.matchAll(/<meta\b((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi))
    if ([attr(match[1]!, "property"), attr(match[1]!, "name")].includes(name))
      return attr(match[1]!, "content");
  return "";
}

export const titleOf = (doc: Doc): string =>
  decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(doc.head)?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();
