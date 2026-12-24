import RELEASES from "@/data/resume/tool-releases.json";
import { monthIndex } from "./dates";

type ToolRelease = {
  name: string;
  aliases?: readonly string[];
  year: number;
  month?: number;
  caseSensitive?: boolean;
  plainWord?: boolean;
  context?: RegExp;
};

const AI_CONTEXT =
  /\b(?:Anthropic|ChatGPT|GPT|OpenAI|Gemini|Copilot|Midjourney|Perplexity|LLMs?|AI|GenAI|chatbots?|prompts?|prompting)\b/;
const FRONT_END_CONTEXT =
  /\b(?:JavaScript|TypeScript|front[- ]?end|components?|SPA|single-page|Nuxt|Vuex|Pinia|React|Angular|HTML|CSS|web app)\b/i;

const CONTEXT: Readonly<Record<string, RegExp>> = {
  Claude: AI_CONTEXT,
  Kafka:
    /\b(?:streams?|streaming|topics?|brokers?|consumers?|producers?|queues?|events?|messages|messaging|pipelines?|clusters?|ZooKeeper|Spark|Flink|RabbitMQ|microservices?)\b/i,
  Tailwind: FRONT_END_CONTEXT,
  Vue: FRONT_END_CONTEXT,
};

const TOOL_RELEASES: readonly ToolRelease[] = RELEASES.map((tool) => {
  const context = CONTEXT[tool.name];
  return context ? { ...tool, context } : tool;
});

export type ToolMention = {
  tool: ToolRelease;
  text: string;
  releasedAt: number;
  start: number;
  end: number;
};

export type FindToolsOptions = {
  heading?: boolean;
};

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const source = (names: readonly string[]) =>
  [...names]
    .sort((a, b) => b.length - a.length)
    .map((name) => escape(name).replace(/ /g, "\\s+"))
    .join("|");

const bounded = (alternatives: string, flags: string) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}.-])(?:${alternatives})(?![\\p{L}\\p{N}]|[.-][\\p{L}\\p{N}])`,
    flags,
  );

const PATTERNS = TOOL_RELEASES.map((tool) => {
  const flags = tool.caseSensitive ? "gu" : "giu";
  const names = source([tool.name, ...(tool.aliases ?? [])]);
  return {
    tool,
    releasedAt: monthIndex(tool.year, (tool.month ?? 1) - 1),
    quick: new RegExp(names, tool.caseSensitive ? "u" : "iu"),
    pattern: bounded(names, flags),
    bare: new RegExp(
      `^${escape(tool.name).replace(/ /g, "\\s+")}$`,
      tool.caseSensitive ? "u" : "iu",
    ),
  };
});

const ANY_TOOL = new RegExp(
  source(TOOL_RELEASES.flatMap((tool) => [tool.name, ...(tool.aliases ?? [])])),
  "iu",
);

const SENTENCE_START = /(?:^|[.!?\n])[\s"'“‘(\[•*–—-]*$/u;

export function findTools(text: string, options: FindToolsOptions = {}): ToolMention[] {
  if (!ANY_TOOL.test(text)) return [];
  const found: ToolMention[] = [];
  for (const { tool, releasedAt, quick, pattern, bare } of PATTERNS) {
    if (!quick.test(text)) continue;
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const isBare = bare.test(match[0]);
      if (isBare && tool.context && !tool.context.test(text)) continue;
      if (isBare && tool.plainWord && !options.heading && SENTENCE_START.test(text.slice(0, start)))
        continue;
      found.push({ tool, text: match[0], releasedAt, start, end: start + match[0].length });
    }
  }
  return found.filter(
    (mention) =>
      !found.some(
        (other) =>
          other !== mention &&
          other.start <= mention.start &&
          other.end >= mention.end &&
          other.end - other.start > mention.end - mention.start,
      ),
  );
}
