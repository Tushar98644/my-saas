// A string JSX runtime for the lean pages (docs/page-weight/architecture.md 4.1): templates that start with
// /** @jsxImportSource @/lean */ render straight to HTML, with no React, no flight data and no hydration.

// Trusted markup: rendered elements, JSON-LD and anything raw() wraps. Every other string is escaped.
export class Html {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

export type Child = Html | string | number | boolean | null | undefined | readonly Child[];

type Props = Record<string, unknown> & { children?: Child };
type Component = (props: Props) => Html;

export function raw(value: string): Html {
  return new Html(value);
}

const TEXT = /[&<>]/g;
const ATTR = /[&"]/g;
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

export function escapeText(value: string): string {
  return value.replace(TEXT, (char) => ENTITIES[char] ?? char);
}

// Elements with no end tag, and those whose end tag HTML lets a page leave out where these templates use them
// (the next sibling of the same kind, or the parent's end, closes them).
const VOID = new Set(["area", "br", "col", "hr", "img", "input", "link", "meta", "source", "wbr"]);
const OPTIONAL_END = new Set(["li", "dt", "dd", "tr", "td", "th", "option"]);
// A value that needs no quotes: nothing HTML would read as the end of it.
const BARE = /^[^\s"'=<>`&]+$/;

function attribute(name: string, value: unknown): string {
  if (value === false || value === null || value === undefined) return "";
  if (value === true) return ` ${name}`;
  const text = String(value);
  return BARE.test(text)
    ? ` ${name}=${text}`
    : ` ${name}="${text.replace(ATTR, (c) => ENTITIES[c] ?? c)}"`;
}

export function renderChildren(children: Child): string {
  if (children === null || children === undefined || typeof children === "boolean") return "";
  if (children instanceof Html) return children.value;
  if (Array.isArray(children))
    return children.map((child: Child) => renderChildren(child)).join("");
  return escapeText(String(children));
}

export function jsx(type: string | Component, props: Props): Html {
  if (typeof type === "function") return type(props);
  const { children, ...rest } = props;
  let open = `<${type}`;
  for (const [name, value] of Object.entries(rest)) open += attribute(name, value);
  open += ">";
  if (VOID.has(type)) return new Html(open);
  const inner = renderChildren(children);
  return new Html(OPTIONAL_END.has(type) ? open + inner : `${open}${inner}</${type}>`);
}

export const jsxs = jsx;

export function Fragment({ children }: { children?: Child }): Html {
  return new Html(renderChildren(children));
}

type Attributes = Record<string, string | number | boolean | null | undefined | Child>;

// eslint-disable-next-line @typescript-eslint/no-namespace -- TypeScript reads JSX types from this namespace
export namespace JSX {
  export type Element = Html;
  export interface IntrinsicElements {
    [tag: string]: Attributes & { children?: Child };
  }
  export interface ElementChildrenAttribute {
    children: unknown;
  }
}
