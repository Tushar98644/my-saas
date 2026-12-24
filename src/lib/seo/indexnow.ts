// Public by design: search engines fetch it from /<key>.txt to check who sent the ping.
export const INDEXNOW_KEY = "6130424be228dbe493dedb6573677d0a";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

// The protocol takes 10,000 URLs a post, but Bing asks to avoid batch mode, so posts stay small.
export const INDEXNOW_BATCH = 10_000;
export const INDEXNOW_POST = 100;

export type SitemapEntry = { url: string; lastmod: string };

export type IndexNowState = { sitemaps: Record<string, Record<string, string>> };
type LegacyState = Record<string, string>;

export function stateOf(saved: unknown): IndexNowState | null {
  if (!saved || typeof saved !== "object") return null;
  if ("sitemaps" in saved) return saved as IndexNowState;
  return { sitemaps: { "/sitemap.xml": saved as LegacyState } };
}

export function keyFilePath(key: string = INDEXNOW_KEY): string {
  return `/${key}.txt`;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

function decode(text: string): string {
  return text.trim().replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => ENTITIES[entity] ?? entity);
}

export function parseSitemap(xml: string): SitemapEntry[] {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, body = ""]) => {
    const loc = /<loc>([\s\S]*?)<\/loc>/.exec(body)?.[1];
    if (!loc) return [];
    const lastmod = /<lastmod>([\s\S]*?)<\/lastmod>/.exec(body)?.[1];
    return [{ url: decode(loc), lastmod: lastmod ? decode(lastmod) : "" }];
  });
}

export function parseSitemapIndex(xml: string): string[] {
  const locs = [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].flatMap(([, body = ""]) => {
    const loc = /<loc>([\s\S]*?)<\/loc>/.exec(body)?.[1];
    return loc ? [decode(loc)] : [];
  });
  return [...new Set(locs)];
}

// A sitemap seen for the first time sends nothing: search engines know its pages already.
export function changedUrls(
  sitemaps: Readonly<Record<string, readonly SitemapEntry[]>>,
  state: IndexNowState | null,
): string[] {
  const urls: string[] = [];
  for (const [path, entries] of Object.entries(sitemaps)) {
    const seen = state?.sitemaps[path];
    if (!seen) continue;
    const now = new Set<string>();
    for (const entry of entries) {
      now.add(entry.url);
      if (seen[entry.url] !== entry.lastmod) urls.push(entry.url);
    }
    for (const url of Object.keys(seen)) if (!now.has(url)) urls.push(url);
  }
  return [...new Set(urls)];
}

export function nextState(
  sitemaps: Readonly<Record<string, readonly SitemapEntry[]>>,
  before: IndexNowState | null = null,
  unsent: ReadonlySet<string> = new Set(),
): IndexNowState {
  const read = Object.fromEntries(
    Object.entries(sitemaps).map(([path, entries]) => {
      const seen = before?.sitemaps[path];
      const left = Object.entries(seen ?? {}).filter(([url]) => unsent.has(url));
      const done = entries.filter((entry) => !seen || !unsent.has(entry.url));
      return [
        path,
        Object.fromEntries([...left, ...done.map((entry) => [entry.url, entry.lastmod])]),
      ];
    }),
  );
  return { sitemaps: { ...before?.sitemaps, ...read } };
}

export type IndexNowPayload = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

// Only the site's own URLs: the protocol refuses a batch with another host in it.
export function indexNowPayloads(
  site: string,
  urls: readonly string[],
  key: string = INDEXNOW_KEY,
  size: number = INDEXNOW_POST,
): IndexNowPayload[] {
  const per = Math.min(Math.max(1, size), INDEXNOW_BATCH);
  const origin = new URL(site);
  const own = urls.filter((url) => {
    try {
      return new URL(url).host === origin.host;
    } catch {
      return false;
    }
  });
  const payloads: IndexNowPayload[] = [];
  for (let start = 0; start < own.length; start += per) {
    payloads.push({
      host: origin.host,
      key,
      keyLocation: new URL(keyFilePath(key), origin).toString(),
      urlList: own.slice(start, start + per),
    });
  }
  return payloads;
}

export function accepted(status: number): boolean {
  return status === 200 || status === 202;
}
