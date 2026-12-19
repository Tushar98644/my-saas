// Crawlers, link previews, test browsers and scripts: not people.
const AUTOMATED_AGENT = new RegExp(
  [
    // Cubot is a phone brand, not a crawler.
    "(?<!cu)bot\\b",
    "crawl",
    "spider",
    "slurp",
    "preview",
    "facebookexternalhit",
    "facebookcatalog",
    "embedly",
    "whatsapp",
    "skypeuripreview",
    "vkshare",
    "pinterest",
    "google-inspectiontool",
    "google-read-aloud",
    "feedfetcher",
    "headlesschrome",
    "lighthouse",
    "pagespeed",
    "phantomjs",
    "puppeteer",
    "playwright",
    "selenium",
    "curl/",
    "wget/",
    "python",
    "httpx",
    "aiohttp",
    "go-http-client",
    "java/",
    "okhttp",
    "axios/",
    "node-fetch",
    "undici",
    "libwww",
    "scrapy",
    "apache-httpclient",
    "postmanruntime",
    "insomnia",
    "uptime",
    "pingdom",
    "monitor",
  ].join("|"),
  "i",
);

export function isAutomatedAgent(userAgent: string | null | undefined): boolean {
  const agent = userAgent?.trim() ?? "";
  if (agent === "") return true;
  return AUTOMATED_AGENT.test(agent);
}
