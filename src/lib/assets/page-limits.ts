// What a finished page may weigh, and where it may load files from (docs/light-pages.md "Limits").
// scripts/checks/page-limits.ts holds every page of a build against this.

const KB = 1024;

// In KB of the page's HTML unpacked, which is what Vercel counts each time it reads a page it saved. About a quarter
// above the heaviest language on 2026-12-23: room for new words, not for a page's styles printed into it again (100 KB).
export const PAGE_LIMIT = 150;
// By address without its language; the first that fits counts.
export const PAGE_LIMITS: readonly (readonly [address: RegExp, kb: number])[] = [
  [/^\/$/, 180], // 146 with its first jobs
  [/^\/companies$/, 180], // 144 with its first companies
  [/^\/map$/, 170], // 138 with every city's jobs
  [/^\/salaries$/, 140], // 111
  [/^\/pricing$/, 70], // 56
  [/^\/login(\/|$)/, 60], // 48
  [/^\/company$/, 55], // 42
  [/^\/resume-builder$/, 215], // 173: a whole resume and every word of the editor
  [/^\/resume-templates$/, 160], // 129: a drawing of each template
];

// "/fr/map" is the page /map.
const LANGUAGE = /^\/(?:en|es|pt-br|fr|de)(?=\/|$)/;
export function limitOf(address: string): number {
  const page = address.replace(LANGUAGE, "") || "/";
  return PAGE_LIMITS.find(([pattern]) => pattern.test(page))?.[1] ?? PAGE_LIMIT;
}

// An attribute's value may hold a ">" (a drawing inside an address), and stands without quotes where it can.
const ATTRIBUTES = String.raw`((?:"[^"]*"|'[^']*'|[^"'>])*)`;
const TAGS = new RegExp(
  String.raw`<!--.*?-->|<(script|style)\b${ATTRIBUTES}>(.*?)</\1>|<(link|img)\b${ATTRIBUTES}>`,
  "gis",
);
const ATTRIBUTE = /([^\s"'=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const FACE = /@font-face\s*\{[^}]*\}/gi;
const ADDRESS = /url\(\s*["']?([^"')]+)/gi;
const LOADED_LINK = /(?:^|\s)(?:stylesheet|preload|modulepreload)(?:\s|$)/i;

function attributes(text: string): Map<string, string> {
  return new Map(
    [...text.matchAll(ATTRIBUTE)].map(([, name = "", a, b, c]) => [
      name.toLowerCase(),
      a ?? b ?? c ?? "",
    ]),
  );
}

// The files a page asks for as soon as it opens: scripts, styles, fonts, and pictures that don't wait to be scrolled to.
function loadedFiles(html: string): string[] {
  const files: (string | undefined)[] = [];
  for (const [, block, blockText = "", inside = "", tag, tagText = ""] of html.matchAll(TAGS)) {
    if (block?.toLowerCase() === "script") files.push(attributes(blockText).get("src"));
    else if (block)
      for (const [face] of inside.matchAll(FACE))
        files.push(...[...face.matchAll(ADDRESS)].map(([, url]) => url));
    else if (tag) {
      const of = attributes(tagText);
      if (tag.toLowerCase() === "link") {
        if (LOADED_LINK.test(of.get("rel") ?? "")) files.push(of.get("href"));
      } else if (of.get("loading")?.toLowerCase() !== "lazy") files.push(of.get("src"));
    }
  }
  return files.filter((file) => file !== undefined);
}

const bareHost = (host: string) => host.toLowerCase().replace(/^www\./, "");
function onSite(file: string, siteHost: string): boolean {
  if (/^\/(?!\/)/.test(file)) return true;
  const host = /^(?:https?:)?\/\/([^/?#]+)/i.exec(file)?.[1];
  return host !== undefined && bareHost(host) === bareHost(siteHost);
}

export type WeighedPage = {
  address: string;
  kb: number;
  limit: number;
  // The files it loads from our own site, each a request that Vercel counts.
  own: string[];
};

export function weighPage(address: string, html: string, siteHost: string): WeighedPage {
  return {
    address,
    kb: Buffer.byteLength(html) / KB,
    limit: limitOf(address),
    own: [...new Set(loadedFiles(html).filter((file) => onSite(file, siteHost)))],
  };
}

export const isBroken = ({ kb, limit, own }: WeighedPage) => kb > limit || own.length > 0;

// One line for each broken page, the heaviest for its limit first.
const MOST_LINES = 20;
const MOST_FILES = 3;
const someOf = (files: readonly string[]) =>
  files.length > MOST_FILES
    ? `${files.slice(0, MOST_FILES).join(", ")} and ${files.length - MOST_FILES} more files`
    : files.join(", ");
export function complaints(pages: readonly WeighedPage[]): string[] {
  const broken = pages.filter(isBroken).sort((a, b) => b.kb / b.limit - a.kb / a.limit);
  const lines = broken.slice(0, MOST_LINES).map(({ address, kb, limit, own }) => {
    const wrong = [
      ...(kb > limit ? [`is ${Math.ceil(kb)} KB, and its limit is ${limit} KB`] : []),
      ...(own.length > 0 ? [`loads ${someOf(own)} from our own site`] : []),
    ];
    return `${address} ${wrong.join("; it also ")}`;
  });
  return broken.length > MOST_LINES
    ? [...lines, `and ${broken.length - MOST_LINES} more pages`]
    : lines;
}
