// AI search and answer crawlers, named so a host-level default can't quietly shut them out.
// GPTBot and ClaudeBot (AI training) are in SLOWED_CRAWLERS instead. Some crawlers merge every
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

// Link-index bots and AI training crawlers send few or no visitors. They read the same pages
// as everyone, at one page a minute (robots.ts): on 2026-12-12, before the host paused the
// site for CPU, AhrefsBot made 7.2K, ClaudeBot 2.4K and GPTBot 1.3K of 16K requests in 12 hours.
// Googlebot, Bingbot, Applebot and the AI search bots (OAI-SearchBot, Claude-SearchBot,
// PerplexityBot) are not slowed: they bring the visitors.
export const SLOWED_CRAWLERS = [
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "Barkrowler",
  "ClaudeBot",
  "GPTBot",
  "CCBot",
  "ShapBot",
  "meta-externalagent",
] as const;
export const SLOWED_CRAWL_DELAY_S = 60;
