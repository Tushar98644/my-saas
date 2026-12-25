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
  "redditbot",
  "Slackbot",
  "WhatsApp",
  "Discordbot",
  "TelegramBot",
] as const;

// Kept off the big page kinds: it read every page daily and its assistant sends few visitors.
export const KEPT_SMALL_CRAWLERS = ["meta-webindexer"] as const;
// The page kinds with thousands of pages each; vercel.json refuses the same paths.
export const BIG_PAGE_KINDS = [
  "companies",
  "company",
  "jobs",
  "startup-jobs",
  "map",
  "salaries",
] as const;

// They send no visitors to our markets, and GPTBot and meta-externalagent ignore the Crawl-delay.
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
  "GoogleOther",
  "Baiduspider",
  "PetalBot",
] as const;
