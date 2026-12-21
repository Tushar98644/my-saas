import type { BlogToolId } from "./tools";

// Plain text with **bold** and [label](/path) links; nothing else is parsed (see ./inline.ts).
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
  // A sample answer or text, quoted, with what makes it work.
  | { type: "example"; title: string; context: string; text: string; why: Inline }
  // A short aside, set apart from the text.
  | { type: "note"; text: Inline }
  // A card for one of Otto's tools, in the flow of the text.
  | { type: "tool"; tool: BlogToolId; text?: Inline };

export type BlogSection = {
  // The heading's anchor; keep it once published, so links to it keep working.
  id: string;
  title: string;
  blocks: readonly BlogBlock[];
};

// The useful thing at the top of an article: a template to copy, a checklist, or one of Otto's tools.
export type BlogTop =
  | {
      kind: "template";
      title: string;
      intro: Inline;
      parts: readonly { label: string; hint: string; text: string }[];
    }
  | { kind: "checklist"; title: string; intro: Inline; items: readonly string[] }
  | { kind: "tool"; tool: BlogToolId; title: string; intro: Inline };

export type BlogFaq = { question: string; answer: Inline };

export type BlogArticle = {
  slug: string;
  // The page title and the search result's, under 60 characters.
  title: string;
  // A short name for the breadcrumb, so it fits one line on a phone.
  crumb: string;
  // The meta description, 140 to 155 characters.
  description: string;
  // One word or two, shown above the title.
  topic: string;
  // Calendar days, YYYY-MM-DD.
  published: string;
  updated: string;
  author: string;
  // The lead under the title.
  lead: Inline;
  top?: BlogTop;
  sections: readonly BlogSection[];
  faq: readonly BlogFaq[];
  tools: readonly BlogToolId[];
  // Slugs of other articles, most related first; the newest others fill the rest.
  related: readonly string[];
};
