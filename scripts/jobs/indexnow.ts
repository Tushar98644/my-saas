// After a production deploy: tells IndexNow engines which sitemap URLs changed since the last run. It reads every
// sitemap the sitemap index names (robots.txt's list: the site's pages, startup jobs and companies) and sends only
// new, moved and removed URLs, 100 a post with a pause between (Bing warns against batch mode). A first run, or a
// sitemap seen for the first time, sends nothing: the engines already crawl the sitemaps (changedUrls).
// Usage: bun scripts/jobs/indexnow.ts --site https://www.ottosensei.com --state .indexnow/state.json [--dry-run]
// It never exits with an error: what a run couldn't send, for a refusal or for time, the next run sends.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  accepted,
  changedUrls,
  indexNowPayloads,
  keyFilePath,
  nextState,
  parseSitemap,
  parseSitemapIndex,
  stateOf,
  type SitemapEntry,
} from "../../src/lib/seo/indexnow";

// The index that names every sitemap; /sitemap.xml alone if the index can't be read.
const SITEMAP_INDEX = "/sitemaps/index.xml";
const FALLBACK = ["/sitemap.xml"];
const TIMEOUT_MS = 20_000;
// Between posts, so a day of changed company pages reaches the engine as a trickle.
const PAUSE_MS = 1_000;
// The workflow step ends at 10 minutes. Stopping before that saves what was sent; the next run carries on from there.
const SEND_MS = 7 * 60_000;

function flag(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? (process.argv[index + 1] ?? null) : null;
}

function readState(path: string) {
  try {
    return stateOf(JSON.parse(readFileSync(path, "utf8")));
  } catch {
    return null;
  }
}

async function get(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

async function sitemapsOf(site: string): Promise<string[]> {
  try {
    const listed = parseSitemapIndex(await get(`${site}${SITEMAP_INDEX}`));
    if (listed.length > 0) return listed;
  } catch (error) {
    console.log(
      `${SITEMAP_INDEX} unread (${error instanceof Error ? error.message : String(error)}).`,
    );
  }
  return FALLBACK.map((path) => `${site}${path}`);
}

async function main(): Promise<void> {
  const site = (flag("site") ?? process.env.OTTO_APP_URL ?? "").replace(/\/+$/, "");
  const statePath = flag("state") ?? ".indexnow/state.json";
  const dryRun = process.argv.includes("--dry-run");
  if (!/^https:\/\//.test(site)) {
    console.log("IndexNow skipped: no https site address (--site or OTTO_APP_URL).");
    return;
  }

  const key = (await get(`${site}${keyFilePath()}`)).trim();
  if (key !== INDEXNOW_KEY) {
    console.log(`IndexNow skipped: ${keyFilePath()} on ${site} doesn't hold the key yet.`);
    return;
  }

  // Each sitemap read from this site by its path, as the index names it by the canonical address.
  const paths = (await sitemapsOf(site)).map((url) => new URL(url, site).pathname);
  const sitemaps: Record<string, SitemapEntry[]> = Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [path, parseSitemap(await get(`${site}${path}`))] as const),
    ),
  );
  const total = Object.values(sitemaps).reduce((sum, entries) => sum + entries.length, 0);
  const sent = readState(statePath);
  const urls = changedUrls(sitemaps, sent);
  const fresh = paths.filter((path) => !sent?.sitemaps[path]);
  console.log(
    `${total} URLs in ${paths.length} sitemaps, ${urls.length} changed to send.` +
      (fresh.length > 0 ? ` First seen, only remembered: ${fresh.join(", ")}.` : ""),
  );
  const save = (unsent: readonly string[] = []) => {
    mkdirSync(dirname(statePath), { recursive: true });
    writeFileSync(statePath, JSON.stringify(nextState(sitemaps, sent, new Set(unsent))));
  };
  if (dryRun) {
    for (const url of urls) console.log(url);
    return;
  }
  if (urls.length === 0) {
    save();
    return;
  }

  const payloads = indexNowPayloads(site, urls);
  const unsentFrom = (index: number) => payloads.slice(index).flatMap((payload) => payload.urlList);
  const stopAt = Date.now() + SEND_MS;
  for (const [index, payload] of payloads.entries()) {
    if (Date.now() > stopAt) {
      const unsent = unsentFrom(index);
      save(unsent);
      console.log(`Out of time: ${unsent.length} URLs wait for the next run.`);
      return;
    }
    if (index > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!accepted(response.status)) {
      save(unsentFrom(index));
      console.log(`IndexNow refused ${payload.urlList.length} URLs: HTTP ${response.status}.`);
      return;
    }
    console.log(`IndexNow took ${payload.urlList.length} URLs: HTTP ${response.status}.`);
  }
  save();
}

main().catch((error: unknown) => {
  console.log(`IndexNow skipped: ${error instanceof Error ? error.message : String(error)}`);
});
