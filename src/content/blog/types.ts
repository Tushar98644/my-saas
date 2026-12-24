import type { BlogToolId } from "./tools";

// Plain text with **bold** and [label](/path) links; nothing else is parsed.
export type Inline = string;

export type BlogBlock =
  | { type: "p"; text: Inline }
  | { type: "ul"; items: readonly Inline[] }
  | { type: "ol"; items: readonly Inline[] }
  | {
      type: "table";
      caption: string;
      head: readonly string[];
      rows: readonly (readonly Inline[])[];
    }
  | { type: "example"; title: string; context: string; text: string; why: Inline }
  | { type: "note"; text: Inline }
  | { type: "tool"; tool: BlogToolId; text?: Inline };

type BlogSection = {
  // Keep it once published: links point to this anchor.
  id: string;
  title: string;
  blocks: readonly BlogBlock[];
};

export type BlogTop =
  | {
      kind: "template";
      title: string;
      intro: Inline;
      parts: readonly { label: string; hint: string; text: string }[];
    }
  | { kind: "checklist"; title: string; intro: Inline; items: readonly string[] }
  | { kind: "tool"; tool: BlogToolId; title: string; intro: Inline };

type BlogFaq = { question: string; answer: Inline };

export type BlogArticle = {
  slug: string;
  title: string;
  crumb: string;
  description: string;
  topic: string;
  published: string;
  updated: string;
  author: string;
  lead: Inline;
  top?: BlogTop;
  sections: readonly BlogSection[];
  faq: readonly BlogFaq[];
  tools: readonly BlogToolId[];
  related: readonly string[];
};
