import { htmlToText } from "@/features/jobs/lib/posting/html";

type PageText = { readonly nodeType: number; readonly textContent: string | null };

export interface PageScope {
  readonly host?: PageNode | null;
  readonly childNodes?: ArrayLike<PageText>;
  querySelector(selectors: string): PageNode | null;
  querySelectorAll(selectors: string): ArrayLike<PageNode>;
}

export interface PageNode {
  readonly tagName: string;
  readonly textContent: string | null;
  readonly innerHTML: string;
  readonly children: ArrayLike<PageNode>;
  readonly parentElement: PageNode | null;
  getAttribute(name: string): string | null;
  querySelector(selectors: string): PageNode | null;
  querySelectorAll(selectors: string): ArrayLike<PageNode>;
  readonly shadowRoot?: PageScope | null;
  readonly childNodes?: ArrayLike<PageText>;
  getRootNode?(): unknown;
  assignedNodes?(options?: { flatten?: boolean }): ArrayLike<PageText>;
}

export type Page = { root: PageNode; url: string; title: string };

export function oneLine(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export function all(root: PageNode | PageScope, selectors: string): PageNode[] {
  return Array.from(root.querySelectorAll(selectors));
}

// Open shadow roots nest a few deep in real forms; Otto's own card is never the page's.
const MAX_SHADOW_DEPTH = 6;
const OWN_HOST = /^OTTO-FOR-CHROME/;

function hosting(node: PageNode): PageScope | null {
  return node.shadowRoot && !OWN_HOST.test(node.tagName) ? node.shadowRoot : null;
}

export function deepAll(
  scope: PageNode | PageScope,
  selectors: string,
  depth = MAX_SHADOW_DEPTH,
): PageNode[] {
  const found = all(scope, selectors);
  if (depth <= 0) return found;
  const everything = all(scope, "*");
  if (!everything.some((node) => hosting(node))) return found;
  const wanted = new Set(found);
  const out: PageNode[] = [];
  for (const node of everything) {
    if (wanted.has(node)) out.push(node);
    const shadow = hosting(node);
    if (shadow) out.push(...deepAll(shadow, selectors, depth - 1));
  }
  return out;
}

export function hasShadowRoots(scope: PageNode | PageScope): boolean {
  return all(scope, "*").some((node) => hosting(node) !== null);
}

export function shadowRoots(scope: PageNode | PageScope, depth = MAX_SHADOW_DEPTH): PageScope[] {
  if (depth <= 0) return [];
  const out: PageScope[] = [];
  for (const node of all(scope, "*")) {
    const shadow = hosting(node);
    if (shadow) out.push(shadow, ...shadowRoots(shadow, depth - 1));
  }
  return out;
}

export function scopeOf(node: PageNode): PageScope | null {
  const root = node.getRootNode?.() as PageScope | null | undefined;
  return root?.host ? root : null;
}

export function hostOf(node: PageNode): PageNode | null {
  return scopeOf(node)?.host ?? null;
}

export function parentOf(node: PageNode): PageNode | null {
  return node.parentElement ?? hostOf(node);
}

const NO_TEXT = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT"]);

function nodeText(node: PageText, depth: number): string {
  if (node.nodeType === 3) return node.textContent ?? "";
  return node.nodeType === 1 ? composedText(node as unknown as PageNode, depth) : "";
}

export function composedText(node: PageNode, depth = MAX_SHADOW_DEPTH): string {
  if (NO_TEXT.has(node.tagName)) return "";
  if (node.tagName === "SLOT" && node.assignedNodes) {
    const assigned = Array.from(node.assignedNodes({ flatten: true }));
    if (assigned.length > 0) return assigned.map((kid) => nodeText(kid, depth)).join("");
  }
  const shadow = depth > 0 ? hosting(node) : null;
  const kids = shadow ? shadow.childNodes : node.childNodes;
  if (!kids) return node.textContent ?? "";
  return Array.from(kids)
    .map((kid) => nodeText(kid, shadow ? depth - 1 : depth))
    .join("");
}

export function textOf(node: PageNode | null | undefined): string {
  if (!node) return "";
  return hosting(node) || node.tagName === "SLOT" || node.querySelector("slot")
    ? composedText(node)
    : (node.textContent ?? "");
}

export function firstText(root: PageNode, selectors: readonly string[]): string {
  for (const selector of selectors) {
    for (const node of all(root, selector)) {
      const text = oneLine(node.textContent);
      if (text) return text;
    }
  }
  return "";
}

export function blockText(node: PageNode): string {
  return htmlToText(node.innerHTML);
}

export function firstBlock(root: PageNode, selectors: readonly string[], min = 40): string {
  for (const selector of selectors) {
    for (const node of all(root, selector)) {
      const text = blockText(node);
      if (text.length >= min) return text;
    }
  }
  return "";
}

export function firstScope(root: PageNode, selectors: readonly string[]): PageNode {
  for (const selector of selectors) {
    const node = root.querySelector(selector);
    if (node) return node;
  }
  return root;
}

export function attribute(root: PageNode, selector: string, name: string): string {
  return oneLine(root.querySelector(selector)?.getAttribute(name));
}
