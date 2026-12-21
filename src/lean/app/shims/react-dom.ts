import ReactDOM from "preact/compat";

// @ts-expect-error -- its types say "export =", its modules have names
export * from "preact/compat";
export default ReactDOM;
export { createRoot, hydrateRoot } from "preact/compat/client";

type Hint = { as?: string; type?: string; crossOrigin?: string; fetchPriority?: string };

// In the browser only: a printed page names its files in its head.
function hint(rel: "preload" | "preconnect", href: string, options: Hint = {}): void {
  if (typeof document === "undefined") return;
  if (document.querySelector(`link[rel=${rel}][href=${JSON.stringify(href)}]`)) return;
  const link = document.createElement("link");
  link.rel = rel;
  link.href = href;
  for (const [name, value] of Object.entries(options)) if (value) link.setAttribute(name, value);
  document.head.append(link);
}
export const preload = (href: string, options?: Hint) => hint("preload", href, options);
export const preconnect = (href: string, options?: Hint) => hint("preconnect", href, options);
