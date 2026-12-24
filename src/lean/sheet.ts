// In the page's own HTML: one request fewer, and an old page never misses its styles.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LeanAssets } from "./assets";
import { LEAN_ASSET_DIR } from "./paths";

const LINK = /<link rel="?stylesheet"?[^>]*>/;
const wordsOf = (text: string) => new Set(text.match(/-?[a-z_][\w-]*/gi));

// Every word in the scripts counts, so no class a script adds is ever missed.
export function classesIn(sheet: string, scripts: string): string[] {
  const words = wordsOf(scripts);
  return classesOf(sheet).filter((name) => words.has(name));
}
const classesOf = (sheet: string) => [
  ...new Set([...sheet.matchAll(/\.(-?[a-z_][\w-]*)/gi)].map(([, name]) => name!)),
];

export async function sheetInside(
  { css: address, scripted = [] }: LeanAssets,
  publicDir: string,
): Promise<(html: string) => string> {
  const { transform } = await import("lightningcss");
  const code = await readFile(path.join(publicDir, LEAN_ASSET_DIR, path.basename(address)));
  const classes = classesOf(code.toString()).filter((name) => !scripted.includes(name));
  const made = new Map<string, string>();
  return (html) => {
    if (!LINK.test(html)) return html;
    const words = wordsOf(html);
    const unused = classes.filter((name) => !words.has(name));
    const key = unused.join();
    const style =
      made.get(key) ??
      transform({
        filename: "page.css",
        code,
        minify: true,
        unusedSymbols: unused,
      }).code.toString();
    made.set(key, style);
    return html.replace(LINK, () => `<style>${style}</style>`);
  };
}
