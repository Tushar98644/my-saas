// AI search and answer crawlers, named so a host-level default can't quietly shut them out.
// GPTBot and ClaudeBot (AI training) are in BLOCKED_CRAWLERS instead. Some crawlers merge every
// group that names them and others take only the first, so each bot is named in one group only.
export const AI_CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
] as const;

// Link-index bots and AI training crawlers send no visitors, so robots.txt shuts them out of
// every page (robots.ts). They were slowed to a page a minute first, but on 2026-12-13 GPTBot
// (about 4 requests a minute from one IP) and meta-externalagent ignored the Crawl-delay and
// made about 2/3 of all requests, on pace to pass the host's free monthly limits within a week.
// Googlebot, Bingbot, Applebot, PetalBot, the AI search bots above and the link-preview bots
// (facebookexternalhit, LinkedInBot, Twitterbot, Slackbot) are not here: they bring the visitors.
export const BLOCKED_CRAWLERS = [
  // Link-index and SEO tools
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "Barkrowler",
  "SerpstatBot",
  "AwarioBot",
  // AI training and dataset crawlers
  "ClaudeBot",
  "anthropic-ai",
  "GPTBot",
  "CCBot",
  "ShapBot",
  "meta-externalagent",
  "FacebookBot",
  "Bytespider",
  "Amazonbot",
  "cohere-ai",
  "Diffbot",
  "Timpibot",
  "ImagesiftBot",
  "omgili",
] as const;
