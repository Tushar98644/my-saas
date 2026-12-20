// IndexNow tells Bing, Yandex, Seznam and Naver which pages changed. The key is public by design:
// search engines fetch it from /<key>.txt to check that the ping comes from the site's owner.
export const INDEXNOW_KEY = "6130424be228dbe493dedb6573677d0a";

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

// The protocol takes up to 10,000 URLs in one post, but Bing Webmaster Tools warns against batch mode (2026-12-16:
// "Avoid IndexNow Batch Mode to prevent excessive server load"), so each post is small.
export const INDEXNOW_BATCH = 10_000;
export const INDEXNOW_POST = 100;

export type SitemapEntry = { url: string; lastmod: string };

// What was last seen, by sitemap path: each URL with the lastmod it had then. A file from before 2026-12-16 is
// one flat map of /sitemap.xml's URLs (LegacyState).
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

// The sitemaps a sitemap index names (/sitemaps/index.xml), each once.
export function parseSitemapIndex(xml: string): string[] {
  const locs = [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].flatMap(([, body = ""]) => {
    const loc = /<loc>([\s\S]*?)<\/loc>/.exec(body)?.[1];
    return loc ? [decode(loc)] : [];
  });
  return [...new Set(locs)];
}

// Only what changed since the last run, sitemap by sitemap: new pages, pages whose lastmod moved and pages gone
// from it (a removed company page, now a 404). Search engines already know every page from the sitemaps, so with no
// state, and for a sitemap seen for the first time, nothing is sent: the run only remembers what it saw.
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

/** What to remember after a run. URLs it had no time to send stay as they were before, so the next run sends them. */
export function nextState(
  sitemaps: Readonly<Record<string, readonly SitemapEntry[]>>,
  before: IndexNowState | null = null,
  unsent: ReadonlySet<string> = new Set(),
): IndexNowState {
  return {
    sitemaps: Object.fromEntries(
      Object.entries(sitemaps).map(([path, entries]) => {
        const seen = before?.sitemaps[path];
        const left = Object.entries(seen ?? {}).filter(([url]) => unsent.has(url));
        // A sitemap seen for the first time sends nothing, so all of it is remembered.
        const done = entries.filter((entry) => !seen || !unsent.has(entry.url));
        return [
          path,
          Object.fromEntries([...left, ...done.map((entry) => [entry.url, entry.lastmod])]),
        ];
      }),
    ),
  };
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

// 200 means received; 202 means received while the engine still checks the key.
export function accepted(status: number): boolean {
  return status === 200 || status === 202;
}
