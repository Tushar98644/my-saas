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

// Elements whose content is not the page's text: skipped whole, when they are closed.
const RAW = new Set(["script", "style", "noscript", "template", "svg"]);
// A tag from its "<". No "<" outside quotes, so a tag that never closes ends at the next one.
const TAG = /<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^"'<>])*)>/iy;
// As deep as browsers nest: deeper elements stay beside each other.
const MAX_DEPTH = 512;

// Every step goes on from where the last one ended, so a broken page (comments, drawings or tags never closed) costs
// no more than a good one: the refresh reads thousands of sites in one thread, and one slow page would stop them all.
export function parseHtml(html: string): Doc {
  const root: El = { tag: "#root", attrs: "", parent: null, kids: [] };
  const doc: Doc = { root, texts: [], links: [], jsonLd: [], head: html.slice(0, 200_000) };
  const open: El[] = [];
  const openTags = new Map<string, number>();
  const top = () => open[open.length - 1] ?? root;
  const close = () => {
    const el = open.pop()!;
    openTags.set(el.tag, openTags.get(el.tag)! - 1);
  };
  // Ends that no later search can find either.
  const never = new Set<string>();
  // Where the element or comment that starts before `from` ends: [its content's end, what follows it].
  const endOf = (name: string, from: number): [number, number] | null => {
    if (never.has(name)) return null;
    const end = name === "!--" ? /-->/g : new RegExp(`</${name}\\s*>`, "gi");
    end.lastIndex = from;
    const found = end.exec(html);
    if (found) return [found.index, end.lastIndex];
    never.add(name);
    return null;
  };
  const addText = (raw: string) => {
    const text = decode(raw)
      .replace(/[\s\u200b]+/g, " ")
      .trim();
    if (!text) return;
    const node: Text = { text, parent: top() };
    node.parent.kids.push(node);
    doc.texts.push(node);
  };
  for (let at = 0; at < html.length;) {
    if (html[at] !== "<") {
      const next = html.indexOf("<", at);
      const end = next < 0 ? html.length : next;
      addText(html.slice(at, end));
      at = end;
      continue;
    }
    if (html.startsWith("<!--", at)) {
      const end = endOf("!--", at + 4);
      at = end ? end[1] : at + 1;
      continue;
    }
    TAG.lastIndex = at;
    const match = TAG.exec(html);
    if (!match) {
      at++;
      continue;
    }
    at = TAG.lastIndex;
    const tag = match[2]!.toLowerCase();
    const attrs = match[3]!;
    if (match[1]) {
      if ((openTags.get(tag) ?? 0) > 0) {
        while (top().tag !== tag) close();
        close();
      }
      continue;
    }
    const end = RAW.has(tag) ? endOf(tag, at) : null;
    if (end) {
      if (tag === "script" && /application\/ld\+json/i.test(attrs))
        try {
          doc.jsonLd.push(JSON.parse(html.slice(at, end[0])));
        } catch {
          // Broken JSON-LD says nothing.
        }
      at = end[1];
      continue;
    }
    if ((CLOSES_P.has(tag) && top().tag === "p") || (tag === "li" && top().tag === "li")) close();
    const el: El = { tag, attrs, parent: top(), kids: [] };
    el.parent!.kids.push(el);
    if (tag === "a") doc.links.push({ href: attr(attrs, "href"), el });
    if (!VOID.has(tag) && !attrs.trimEnd().endsWith("/") && open.length < MAX_DEPTH) {
      open.push(el);
      openTags.set(tag, (openTags.get(tag) ?? 0) + 1);
    }
  }
  return doc;
}

export const inside = (node: El | Text, el: El): boolean => {
  let up: El | null = "tag" in node ? node : node.parent;
  while (up && up !== el) up = up.parent;
  return up === el;
};

export function metaContent(doc: Doc, name: string): string {
  for (const match of doc.head.matchAll(/<meta\b((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi))
    if ([attr(match[1]!, "property"), attr(match[1]!, "name")].includes(name))
      return attr(match[1]!, "content");
  return "";
}

export const titleOf = (doc: Doc): string =>
  decode(/<title[^<>]*>([^<]*)/i.exec(doc.head)?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();
