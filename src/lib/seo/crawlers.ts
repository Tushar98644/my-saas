// Some crawlers merge every group that names them, others take only the first: name each once.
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

export const LINK_PREVIEWS = [
  "facebookexternalhit",
  "meta-externalfetcher",
  "LinkedInBot",
  "Twitterbot",
  "Slackbot",
  "WhatsApp",
  "Discordbot",
  "TelegramBot",
] as const;

// They send no visitors, and GPTBot and meta-externalagent ignore the Crawl-delay.
export const BLOCKED_CRAWLERS = [
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "Barkrowler",
  "SerpstatBot",
  "AwarioBot",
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
